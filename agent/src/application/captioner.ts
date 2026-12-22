import type { Transcript } from '@poc/protocol';
import { SegmentAssembler, type Segment } from '../domain/segment.ts';
import type { AudioSource, Speaker, SttStream } from './ports.ts';

const MAX_RETRIES = 3;
const DRAIN_TIMEOUT_MS = 5000;

export type CaptionerDeps<Frame> = {
  openStt(): SttStream<Frame>;
  publish(transcript: Transcript, spokeUntil?: number): Promise<void>;
  reportHealth(ok: boolean): void;
  newId(): string;
  log?(message: string, error?: unknown): void;
  retryDelayMs?: number;
};

type Job = { stopped: boolean; cancel(): void; done: Promise<void> };

/** Giữ đúng một phiên STT cho mỗi mic đang bật. */
export class Captioner<Frame> {
  private readonly deps: CaptionerDeps<Frame>;
  private readonly jobs = new Map<string, Job>();

  constructor(deps: CaptionerDeps<Frame>) {
    this.deps = deps;
  }

  start(key: string, speaker: Speaker, openAudio: () => AudioSource<Frame>): void {
    if (this.jobs.has(key)) return;
    const job: Job = { stopped: false, cancel: () => {}, done: Promise.resolve() };
    this.jobs.set(key, job);
    job.done = this.run(job, speaker, openAudio);
  }

  async stop(key: string): Promise<void> {
    const job = this.jobs.get(key);
    if (!job) return;
    this.jobs.delete(key);
    job.stopped = true;
    job.cancel();
    await job.done;
  }

  async stopAll(): Promise<void> {
    await Promise.all([...this.jobs.keys()].map((key) => this.stop(key)));
  }

  private async run(job: Job, speaker: Speaker, openAudio: () => AudioSource<Frame>): Promise<void> {
    const assembler = new SegmentAssembler(this.deps.newId);
    let failures = 0;
    while (!job.stopped) {
      try {
        await this.session(job, speaker, openAudio(), assembler, () => {
          failures = 0;
          this.deps.reportHealth(true);
        });
        if (!job.stopped) throw new Error('STT đóng khi mic vẫn bật');
      } catch (error) {
        if (job.stopped) break;
        this.deps.log?.(`Phụ đề của ${speaker.identity} bị ngắt`, error);
        if (++failures > MAX_RETRIES) {
          this.deps.reportHealth(false);
          break;
        }
        await new Promise((r) => setTimeout(r, (this.deps.retryDelayMs ?? 1000) * failures));
      }
    }
  }

  private async session(
    job: Job,
    speaker: Speaker,
    audio: AudioSource<Frame>,
    assembler: SegmentAssembler,
    onResult: () => void,
  ): Promise<void> {
    const stream = this.deps.openStt();
    let drain: ReturnType<typeof setTimeout> | undefined;
    let over = false;
    job.cancel = () => audio.cancel();

    const pumping = (async () => {
      for await (const frame of audio.frames) {
        if (over) return;
        stream.push(frame);
      }
      if (over) return;
      stream.end();
      drain = setTimeout(() => stream.close(), DRAIN_TIMEOUT_MS);
    })();

    try {
      for await (const event of stream.events) {
        onResult();
        if (event.type === 'interim') await this.send(speaker, assembler.interim(event.text, event.lang));
        else if (event.type === 'final') await this.send(speaker, assembler.final(event.text, event.lang, event.endedAt));
        else await this.send(speaker, assembler.end());
      }
    } finally {
      over = true;
      clearTimeout(drain);
      audio.cancel();
      stream.close();
      await pumping.catch((error) => this.deps.log?.('Lỗi đọc âm thanh', error));
      await this.send(speaker, assembler.end());
    }
  }

  private async send(speaker: Speaker, segment: Segment | null): Promise<void> {
    if (!segment) return;
    const { spokeUntil, ...rest } = segment;
    try {
      await this.deps.publish({ v: 1, speakerIdentity: speaker.identity, speakerName: speaker.name, ...rest }, spokeUntil);
    } catch (error) {
      // Mất một dòng phụ đề không đáng để dựng lại phiên STT.
      this.deps.log?.('Không gửi được phụ đề', error);
    }
  }
}
