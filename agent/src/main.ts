import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { AutoSubscribe, cli, defineAgent, log, ServerOptions, type JobContext } from '@livekit/agents';
import {
  ParticipantKind,
  RoomEvent,
  TrackKind,
  TrackSource,
  type AudioFrame,
  type Participant,
  type RemoteParticipant,
  type RemoteTrackPublication,
  type TrackPublication,
} from '@livekit/rtc-node';
import {
  ACK_TOPIC,
  AGENT_NAME,
  CAPTIONS_ATTRIBUTE,
  CONFUSED_TOPIC,
  EXPLAIN_RPC,
  explainRequestSchema,
  HISTORY_RPC,
  HISTORY_TOPIC,
  parseAck,
  parseWith,
  RESPOND_RPC,
  respondRequestSchema,
  STT_STATUS_ATTRIBUTE,
  SUMMARIZE_RPC,
  SUMMARY_TOPIC,
  TRANSCRIPT_TOPIC,
  TRANSLATE_ATTRIBUTE,
  TRANSLATION_TOPIC,
} from '@poc/protocol';
import { Captioner } from './application/captioner.ts';
import { MeetingMetrics } from './application/meetingMetrics.ts';
import { MeetingRecord } from './application/meetingRecord.ts';
import { SummaryKeeper } from './application/summaryKeeper.ts';
import { TranslationQueue } from './application/translationQueue.ts';
import { toMarkdown } from './domain/summaryRules.ts';
import { createGeminiExplainer } from './infrastructure/geminiExplainer.ts';
import { createGeminiSummarizer } from './infrastructure/geminiSummarizer.ts';
import { saveOutput } from './infrastructure/outputFile.ts';
import { createGeminiTranslator } from './infrastructure/geminiTranslator.ts';
import { openSttStream, sttProvider } from './infrastructure/sttStream.ts';
import { openTrackAudio } from './infrastructure/roomAudio.ts';

const SUMMARY_EVERY_MS = 3 * 60_000;

export default defineAgent({
  entry: async (ctx: JobContext) => {
    const logger = log();
    const report = (message: string, error?: unknown) => logger.warn({ err: error }, message);
    const provider = sttProvider(process.env.STT_PROVIDER);
    logger.info(`STT: ${provider}`);
    const metrics = new MeetingMetrics();
    const record = createRecord(metrics);
    const translations = createTranslations(ctx, metrics, record, report);
    const summaries = createSummaries(ctx, metrics, record, report);
    let open = 0;
    const captioner = new Captioner({
      openStt: () => {
        const stream = openSttStream(provider, report);
        logger.info(`Mở luồng STT (${++open} đang mở)`);
        let closed = false;
        return {
          ...stream,
          push: (frame: AudioFrame) => {
            metrics.sttAudio(frame.samplesPerChannel / frame.sampleRate);
            stream.push(frame);
          },
          close: () => {
            stream.close();
            if (closed) return;
            closed = true;
            logger.info(`Đóng luồng STT (${--open} đang mở)`);
          },
        };
      },
      publish: async (transcript, spokeUntil) => {
        // Ghi trước khi gửi: lúc phòng đóng không gửi được nữa nhưng vẫn cần cho bản tóm tắt cuối.
        if (transcript.isFinal) {
          summaries?.add(transcript);
          record.addLine(transcript);
        }
        await ctx.room.localParticipant?.sendText(JSON.stringify(transcript), { topic: TRANSCRIPT_TOPIC });
        if (transcript.isFinal) metrics.captionSent(transcript.segmentId, spokeUntil);
        // Câu gốc đã đi trước, bản dịch gửi sau theo segmentId.
        if (transcript.isFinal) translations?.submit(transcript);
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
      // Chỉ nghe người tự bật phụ đề.
      if (participant.attributes[CAPTIONS_ATTRIBUTE] !== 'on') return;
      const speaker = { identity: participant.identity, name: participant.name || participant.identity };
      captioner.start(sid, speaker, () => openTrackAudio(track));
    };
    const ignore = (publication: TrackPublication) => {
      if (publication.sid) void captioner.stop(publication.sid);
    };

    // Chỉ tải âm thanh của người đã bật phụ đề; tiếng của người khác không tới agent.
    const sync = (publication: RemoteTrackPublication, participant: RemoteParticipant) => {
      if (publication.source !== TrackSource.SOURCE_MICROPHONE || participant.kind === ParticipantKind.AGENT) return;
      const wanted = participant.attributes[CAPTIONS_ATTRIBUTE] === 'on';
      publication.setSubscribed(wanted);
      if (wanted) listen(publication, participant);
      else ignore(publication);
    };
    const syncAll = (participant: RemoteParticipant) => {
      for (const publication of participant.trackPublications.values()) sync(publication, participant);
    };

    // Đăng ký trước khi kết nối để không sót người đã ở sẵn trong phòng.
    ctx.room
      .on(RoomEvent.TrackPublished, sync)
      .on(RoomEvent.TrackSubscribed, (_track, publication, participant) => listen(publication, participant))
      .on(RoomEvent.TrackUnsubscribed, (_track, publication) => ignore(publication))
      .on(RoomEvent.TrackUnpublished, (publication) => ignore(publication))
      .on(RoomEvent.TrackMuted, (publication) => ignore(publication))
      .on(RoomEvent.TrackUnmuted, (publication, participant) => listen(publication, participant))
      .on(RoomEvent.ParticipantAttributesChanged, (changed, participant) => {
        const remote = ctx.room.remoteParticipants.get(participant.identity);
        if (CAPTIONS_ATTRIBUTE in changed && remote) syncAll(remote);
      })
      .on(RoomEvent.ParticipantDisconnected, (participant) => {
        for (const publication of participant.trackPublications.values()) ignore(publication);
      });
    ctx.addShutdownCallback(async () => {
      await captioner.stopAll();
      translations?.stop();
      clearInterval(timer);
      const summary = await summaries?.finish();
      const room = ctx.room.name ?? 'room';
      // Máy cloud có thể không cho ghi và không giữ đĩa, nên số đo còn được ghi vào log.
      const save = (extension: 'md' | 'json', content: string) =>
        saveOutput(room, extension, content)
          .then((path) => logger.info(`Đã ghi: ${path}`))
          .catch((error) => report('Không ghi được file', error));
      if (summary) await save('md', toMarkdown(record.setSummary(summary)));
      const measured = JSON.stringify({ room, stt: provider, ...metrics.report() });
      logger.info(`METRICS ${measured}`);
      await save('json', measured);
    });
    let timer: ReturnType<typeof setInterval> | undefined;
    ctx.room.registerTextStreamHandler(ACK_TOPIC, (reader) => {
      void reader.readAll().then((json) => {
        const ack = parseAck(json);
        if (ack) metrics.shown(ack.segmentId, ack.kind);
      });
    });
    await ctx.connect(undefined, AutoSubscribe.SUBSCRIBE_NONE);
    // Người vào trước agent không phát sự kiện TrackPublished.
    for (const participant of ctx.room.remoteParticipants.values()) syncAll(participant);
    registerAssist(ctx, record, report);
    if (summaries) {
      ctx.room.localParticipant?.registerRpcMethod(SUMMARIZE_RPC, ({ payload }) => summaries.request(payload === 'final'));
      timer = setInterval(() => void summaries.periodic(), SUMMARY_EVERY_MS);
    }
  },
});

function createRecord(metrics: MeetingMetrics) {
  const { GEMINI_API_KEY, GEMINI_TRANSLATE_MODEL, GEMINI_TRANSLATE_FALLBACK_MODEL } = process.env;
  if (!GEMINI_API_KEY) return new MeetingRecord(null);
  const models = [GEMINI_TRANSLATE_MODEL || 'gemini-3.1-flash-lite', GEMINI_TRANSLATE_FALLBACK_MODEL || 'gemini-3.5-flash-lite'];
  return new MeetingRecord(createGeminiExplainer(new GoogleGenAI({ apiKey: GEMINI_API_KEY }), models, metrics.modelCall.bind(metrics)));
}

/** Lấy lại phần đã nói, hỏi "chưa hiểu" và chốt việc. Người gọi chỉ là người trong phòng này. */
function registerAssist(ctx: JobContext, record: MeetingRecord, report: (message: string, error?: unknown) => void) {
  const agent = ctx.room.localParticipant;
  if (!agent) return;
  const send = (value: unknown, topic: string, to: string[]) =>
    agent.sendText(JSON.stringify(value), { topic, destinationIdentities: to });

  agent.registerRpcMethod(HISTORY_RPC, async ({ callerIdentity }) => {
    await send(record.history(), HISTORY_TOPIC, [callerIdentity]);
    return 'ok';
  });

  agent.registerRpcMethod(EXPLAIN_RPC, async ({ callerIdentity, payload }) => {
    const request = parseWith(explainRequestSchema, payload);
    const answer = request && await record.explain(request.segmentId, request.lang, callerIdentity).catch((error) => {
      report('Không giải thích được', error);
      return null;
    });
    if (answer?.isNew) {
      const { segmentId, text, speakerIdentity } = answer.line;
      void send({ v: 1, segmentId, text, count: answer.count }, CONFUSED_TOPIC, [speakerIdentity])
        .catch((error) => report('Không báo được người nói', error));
    }
    return JSON.stringify({ text: answer?.text ?? null });
  });

  agent.registerRpcMethod(RESPOND_RPC, async ({ callerIdentity, payload }) => {
    const request = parseWith(respondRequestSchema, payload);
    const name = ctx.room.remoteParticipants.get(callerIdentity)?.name;
    const summary = request && name ? record.respond(request.task, name, request.accepted) : null;
    if (!summary) return 'refused';
    await agent.sendText(JSON.stringify(summary), { topic: SUMMARY_TOPIC });
    return 'ok';
  });
}

function createSummaries(ctx: JobContext, metrics: MeetingMetrics, record: MeetingRecord, report: (message: string, error?: unknown) => void) {
  const { GEMINI_API_KEY, GEMINI_SUMMARY_MODEL, GEMINI_TRANSLATE_MODEL, GEMINI_TRANSLATE_FALLBACK_MODEL } = process.env;
  if (!GEMINI_API_KEY) return null;
  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  const lite = [GEMINI_TRANSLATE_FALLBACK_MODEL || 'gemini-3.5-flash-lite', GEMINI_TRANSLATE_MODEL || 'gemini-3.1-flash-lite'];
  const onCall = metrics.modelCall.bind(metrics);
  return new SummaryKeeper({
    // Model lite hay trả 503 lúc đông: thử thêm một lượt. Tổng thời gian ngắn hơn hạn chờ của nút bấm (40 giây).
    live: createGeminiSummarizer(ai, [...lite, lite[0]!], 12_000, onCall),
    // Phải xong trước khi agent bị tắt (60 giây).
    final: createGeminiSummarizer(ai, [GEMINI_SUMMARY_MODEL || 'gemini-3.8-flash', lite[0]!], 20_000, onCall),
    publish: async (summary) => {
      const current = record.setSummary(summary);
      if (!ctx.room.isConnected) return; // bản cuối: phòng đã đóng, chỉ còn ghi ra
      await ctx.room.localParticipant?.sendText(JSON.stringify(current), { topic: SUMMARY_TOPIC });
    },
    log: report,
  });
}

function createTranslations(ctx: JobContext, metrics: MeetingMetrics, record: MeetingRecord, report: (message: string, error?: unknown) => void) {
  const { GEMINI_API_KEY, GEMINI_TRANSLATE_MODEL, GEMINI_TRANSLATE_FALLBACK_MODEL } = process.env;
  if (!GEMINI_API_KEY) {
    report('Thiếu GEMINI_API_KEY, tắt dịch');
    return null;
  }
  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  const onCall = metrics.modelCall.bind(metrics);
  return new TranslationQueue({
    primary: createGeminiTranslator(ai, GEMINI_TRANSLATE_MODEL || 'gemini-3.1-flash-lite', onCall),
    fallback: createGeminiTranslator(ai, GEMINI_TRANSLATE_FALLBACK_MODEL || 'gemini-3.5-flash-lite', onCall),
    listeners: (lang) =>
      [...ctx.room.remoteParticipants.values()]
        .filter((p) => p.attributes[TRANSLATE_ATTRIBUTE] === lang)
        .map((p) => p.identity),
    publish: async (translation, to) => {
      record.addTranslation(translation);
      await ctx.room.localParticipant?.sendText(JSON.stringify(translation), {
        topic: TRANSLATION_TOPIC,
        destinationIdentities: to,
      });
      metrics.translationSent(translation.segmentId, translation.text !== null);
    },
    log: report,
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  cli.runApp(new ServerOptions({
    agent: fileURLToPath(import.meta.url),
    // Bản deploy dùng tên riêng, nếu không LiveKit chia phòng ngẫu nhiên giữa nó và agent chạy local.
    agentName: process.env.AGENT_NAME || AGENT_NAME,
    // Render cấp cổng qua PORT; cổng này cũng là chỗ để ping.
    ...(process.env.PORT ? { port: Number(process.env.PORT) } : {}),
    // Máy free chỉ có 512 MB và một phần CPU: chuẩn bị sẵn đúng một tiến trình, không tự từ chối việc vì tải cao.
    numIdleProcesses: 1,
    loadThreshold: Infinity,
    // Với 0,1 CPU, tiến trình cho một phòng cần lâu hơn 10 giây mặc định để khởi động.
    initializeProcessTimeout: 120_000,
  }));
}
