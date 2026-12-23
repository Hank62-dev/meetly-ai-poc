import type { Ack } from '@poc/protocol';

export type ModelCall = {
  purpose: 'translate' | 'summary' | 'explain';
  model: string;
  ok: boolean;
  inputTokens?: number;
  outputTokens?: number;
};

type Step = 'caption' | 'captionShown' | 'translation' | 'translationShown';
type Total = Omit<ModelCall, 'ok' | 'inputTokens' | 'outputTokens'> & {
  calls: number;
  failed: number;
  inputTokens: number;
  outputTokens: number;
};

/** Số đo của một buổi họp: chỉ có số, không giữ lời ai nói. */
export class MeetingMetrics {
  private readonly now: () => number;
  private readonly startedAt: number;
  private readonly endedAt = new Map<string, number>();
  private readonly samples: Record<Step, number[]> = { caption: [], captionShown: [], translation: [], translationShown: [] };
  private readonly calls = new Map<string, Total>();
  private sentences = 0;
  private failedTranslations = 0;
  private sttSeconds = 0;

  constructor(now: () => number = Date.now) {
    this.now = now;
    this.startedAt = now();
  }

  /** `spokeUntil`: lúc người nói dứt lời, nếu STT cho biết. */
  captionSent(segmentId: string, spokeUntil: number | undefined): void {
    this.sentences++;
    if (spokeUntil === undefined) return;
    this.endedAt.set(segmentId, spokeUntil);
    this.sample('caption', segmentId);
  }

  translationSent(segmentId: string, ok: boolean): void {
    if (ok) this.sample('translation', segmentId);
    else this.failedTranslations++;
  }

  /** Người xem báo đã nhận; thời gian gồm cả chiều báo về nên hơi cao hơn thật. */
  shown(segmentId: string, kind: Ack['kind']): void {
    this.sample(kind === 'caption' ? 'captionShown' : 'translationShown', segmentId);
  }

  modelCall({ purpose, model, ok, inputTokens = 0, outputTokens = 0 }: ModelCall): void {
    const key = `${purpose}:${model}`;
    const total = this.calls.get(key) ?? { purpose, model, calls: 0, failed: 0, inputTokens: 0, outputTokens: 0 };
    total.calls++;
    if (!ok) total.failed++;
    total.inputTokens += inputTokens;
    total.outputTokens += outputTokens;
    this.calls.set(key, total);
  }

  sttAudio(seconds: number): void {
    this.sttSeconds += seconds;
  }

  report() {
    const stats = (values: number[]) => {
      const sorted = [...values].sort((a, b) => a - b);
      const rank = (p: number) => sorted[Math.ceil(p * sorted.length) - 1] ?? null;
      return { count: sorted.length, p50: rank(0.5), p95: rank(0.95), max: sorted.at(-1) ?? null };
    };
    const minutes = (ms: number) => Math.round(ms / 600) / 100;
    return {
      agentMinutes: minutes(this.now() - this.startedAt),
      sttMinutes: minutes(this.sttSeconds * 1000),
      sentences: this.sentences,
      failedTranslations: this.failedTranslations,
      latencyMs: {
        caption: stats(this.samples.caption),
        captionShown: stats(this.samples.captionShown),
        translation: stats(this.samples.translation),
        translationShown: stats(this.samples.translationShown),
      },
      modelCalls: [...this.calls.values()],
    };
  }

  private sample(step: Step, segmentId: string): void {
    const end = this.endedAt.get(segmentId);
    if (end !== undefined) this.samples[step].push(Math.round(this.now() - end));
  }
}
