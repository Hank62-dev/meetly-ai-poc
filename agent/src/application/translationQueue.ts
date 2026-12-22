import { targetLanguageSchema, type TargetLanguage, type Translation } from '@poc/protocol';
import { needsTranslation } from '../domain/translationRules.ts';

/** Trả về bản dịch theo đúng thứ tự và số lượng câu gửi vào. */
export type Translator = (texts: string[], target: TargetLanguage) => Promise<string[]>;

export type TranslationQueueDeps = {
  primary: Translator;
  fallback: Translator;
  /** Identity của những người đang muốn đọc ngôn ngữ này. */
  listeners(lang: TargetLanguage): string[];
  publish(translation: Translation, to: string[]): Promise<void>;
  log?(message: string, error?: unknown): void;
  maxCallsPerMinute?: number;
  maxAgeMs?: number;
  now?(): number;
};

type Item = { segmentId: string; text: string; target: TargetLanguage; queuedAt: number };

const MAX_BATCH = 10;

/** Một lần gọi cho mỗi (câu, ngôn ngữ); hết lượt trong phút thì gộp các câu đang chờ. */
export class TranslationQueue {
  private readonly deps: TranslationQueueDeps;
  private pending: Item[] = [];
  private calls: number[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(deps: TranslationQueueDeps) {
    this.deps = deps;
  }

  submit(segment: { segmentId: string; text: string; lang: string }): void {
    for (const target of targetLanguageSchema.options) {
      if (!this.deps.listeners(target).length || !needsTranslation(segment.text, segment.lang, target)) continue;
      this.pending.push({ segmentId: segment.segmentId, text: segment.text, target, queuedAt: this.now() });
    }
    this.pump();
  }

  pump(): void {
    clearTimeout(this.timer);
    const limit = this.deps.maxCallsPerMinute ?? 15;
    while (this.pending.length) {
      this.dropStale();
      if (!this.pending.length) return;
      this.calls = this.calls.filter((at) => this.now() - at < 60_000);
      if (this.calls.length >= limit) {
        this.timer = setTimeout(() => this.pump(), this.calls[0]! + 60_000 - this.now());
        this.timer.unref?.();
        return;
      }
      const target = this.pending[0]!.target;
      const batch = this.pending.filter((i) => i.target === target).slice(0, MAX_BATCH);
      this.pending = this.pending.filter((i) => !batch.includes(i));
      this.calls.push(this.now());
      void this.translate(batch, target);
    }
  }

  stop(): void {
    clearTimeout(this.timer);
    this.pending = [];
  }

  private dropStale(): void {
    const maxAge = this.deps.maxAgeMs ?? 20_000;
    const stale = this.pending.filter((i) => this.now() - i.queuedAt > maxAge);
    this.pending = this.pending.filter((i) => !stale.includes(i));
    for (const item of stale) void this.send(item, null);
  }

  private async translate(batch: Item[], target: TargetLanguage): Promise<void> {
    const { primary, fallback } = this.deps;
    let result: string[] | null = null;
    for (const [attempt, translator] of [primary, primary, fallback].entries()) {
      // Lần thử lại cũng ăn vào hạn mức; lượt đầu đã được tính lúc lấy câu ra.
      if (attempt > 0) this.calls.push(this.now());
      try {
        const reply = await translator(batch.map((i) => i.text), target);
        if (reply.length !== batch.length) throw new Error(`Nhận ${reply.length}/${batch.length} câu`);
        result = reply;
        break;
      } catch (error) {
        this.deps.log?.('Dịch không thành công', error);
      }
    }
    await Promise.all(batch.map((item, i) => this.send(item, result?.[i]?.trim() || null)));
  }

  private async send(item: Item, text: string | null): Promise<void> {
    // Hỏi lại lúc gửi: người xem có thể đã đổi ngôn ngữ hoặc rời phòng.
    const to = this.deps.listeners(item.target);
    if (!to.length) return;
    try {
      await this.deps.publish({ v: 1, segmentId: item.segmentId, lang: item.target, text }, to);
    } catch (error) {
      this.deps.log?.('Không gửi được bản dịch', error);
    }
  }

  private now(): number {
    return this.deps.now?.() ?? Date.now();
  }
}
