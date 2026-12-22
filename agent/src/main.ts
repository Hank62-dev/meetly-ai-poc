import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { AutoSubscribe, cli, defineAgent, log, ServerOptions, type JobContext } from '@livekit/agents';
import {
  ParticipantKind,
  RoomEvent,
  TrackKind,
  TrackSource,
  type Participant,
  type TrackPublication,
} from '@livekit/rtc-node';
import { AGENT_NAME, STT_STATUS_ATTRIBUTE, TRANSCRIPT_TOPIC } from '@poc/protocol';
import { Captioner } from './application/captioner.ts';
import { openSttStream, sttProvider } from './infrastructure/sttStream.ts';
import { openTrackAudio } from './infrastructure/roomAudio.ts';

export default defineAgent({
  entry: async (ctx: JobContext) => {
    const logger = log();
    const report = (message: string, error?: unknown) => logger.warn({ err: error }, message);
    const provider = sttProvider(process.env.STT_PROVIDER);
    logger.info(`STT: ${provider}`);
    let open = 0;
    const captioner = new Captioner({
      openStt: () => {
        const stream = openSttStream(provider, report);
        logger.info(`Mở luồng STT (${++open} đang mở)`);
        let closed = false;
        return {
          ...stream,
          close: () => {
            stream.close();
            if (closed) return;
            closed = true;
            logger.info(`Đóng luồng STT (${--open} đang mở)`);
          },
        };
      },
      publish: async (transcript) => {
        await ctx.room.localParticipant?.sendText(JSON.stringify(transcript), { topic: TRANSCRIPT_TOPIC });
      },
      reportHealth: (ok) => {
        const value = ok ? '' : 'error';
        const agent = ctx.room.localParticipant;
        if (!agent || (agent.attributes[STT_STATUS_ATTRIBUTE] ?? '') === value) return;
        void agent.setAttributes({ [STT_STATUS_ATTRIBUTE]: value }).catch((e) => report('Không đặt được trạng thái', e));
      },
      newId: randomUUID,
      log: report,
    });

    const listen = (publication: TrackPublication, participant: Participant) => {
      const { track, sid } = publication;
      if (!track || !sid || publication.muted) return;
      if (track.kind !== TrackKind.KIND_AUDIO || publication.source !== TrackSource.SOURCE_MICROPHONE) return;
      if (participant.kind === ParticipantKind.AGENT) return;
      const speaker = { identity: participant.identity, name: participant.name || participant.identity };
      captioner.start(sid, speaker, () => openTrackAudio(track));
    };
    const ignore = (publication: TrackPublication) => {
      if (publication.sid) void captioner.stop(publication.sid);
    };

    // Đăng ký trước khi kết nối để không sót người đã ở sẵn trong phòng.
    ctx.room
      .on(RoomEvent.TrackSubscribed, (_track, publication, participant) => listen(publication, participant))
      .on(RoomEvent.TrackUnsubscribed, (_track, publication) => ignore(publication))
      .on(RoomEvent.TrackUnpublished, (publication) => ignore(publication))
      .on(RoomEvent.TrackMuted, (publication) => ignore(publication))
      .on(RoomEvent.TrackUnmuted, (publication, participant) => listen(publication, participant))
      .on(RoomEvent.ParticipantDisconnected, (participant) => {
        for (const publication of participant.trackPublications.values()) ignore(publication);
      });
    ctx.addShutdownCallback(() => captioner.stopAll());
    await ctx.connect(undefined, AutoSubscribe.AUDIO_ONLY);
  },
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  cli.runApp(new ServerOptions({ agent: fileURLToPath(import.meta.url), agentName: AGENT_NAME }));
}
