import type { SummarizeReply, Summary } from '@poc/protocol';
import { keepKnownAssignees, type SummaryDraft } from '../domain/summaryRules.ts';

export type SummaryLine = { segmentId: string; speakerName: string; text: string };
export type SummaryInput = { previous: SummaryDraft | null; lines: SummaryLine[] };
export type Summarizer = (input: SummaryInput) => Promise<SummaryDraft>;

export type SummaryKeeperDeps = {
  /** Model cho bản định kỳ và bấm nút. */
  live: Summarizer;
  /** Model cho bản cuối, quota ít hơn. */
  final: Summarizer;
  publish(summary: Summary): Promise<void>;
  log?(message: string, error?: unknown): void;
  now?(): number;
};

const MIN_NEW_LINES = 8;
const MIN_GAP_MS = 30_000;

/** Tóm tắt cộng dồn: bản trước cộng các câu mới. Không có câu mới thì không gọi model. */
export class SummaryKeeper {
  private readonly deps: SummaryKeeperDeps;
  private fresh: SummaryLine[] = [];
  private latest: Summary | null = null;
  private running: Promise<boolean> | null = null;
  /** Mọi tên và lời đã nghe, để kiểm tra người được giao việc. */
  private mentioned = '';

  constructor(deps: SummaryKeeperDeps) {
    this.deps = deps;
  }

  add(line: SummaryLine): void {
    this.fresh.push(line);
    this.mentioned += `\n${line.speakerName}: ${line.text}`;
  }

  async periodic(): Promise<void> {
    if (this.fresh.length >= MIN_NEW_LINES) await this.run(this.deps.live);
  }

  /** `final`: trợ lý sắp ra khỏi phòng, lấy hết câu mới dù vừa tóm tắt xong. */
  async request(final = false): Promise<SummarizeReply> {
    if (final) await this.running;
    const recent = !final && this.latest && this.now() - this.latest.generatedAt < MIN_GAP_MS;
    if (this.latest && !this.running && (recent || !this.fresh.length)) {
      await this.send(this.latest); // cho cả người vào sau
      return 'ok';
    }
    if (!this.running && !this.fresh.length) return 'empty';
    return (await this.run(this.deps.live)) ? 'ok' : 'error';
  }

  /** Bản cuối khi phòng đóng. Lỗi thì trả bản gần nhất. */
  async finish(): Promise<Summary | null> {
    await this.running;
    if (this.fresh.length) await this.run(this.deps.final);
    return this.latest;
  }

  private run(summarize: Summarizer): Promise<boolean> {
    this.running ??= this.summarize(summarize).finally(() => (this.running = null));
    return this.running;
  }

  private async summarize(summarize: Summarizer): Promise<boolean> {
    const lines = [...this.fresh];
    try {
      const previous = this.latest && { keyPoints: this.latest.keyPoints, actionItems: this.latest.actionItems };
      const draft = keepKnownAssignees(await summarize({ previous, lines }), this.mentioned);
      this.latest = { v: 1, generatedAt: this.now(), upToSegmentId: lines.at(-1)!.segmentId, ...draft };
    } catch (error) {
      this.deps.log?.('Tóm tắt không thành công', error);
      return false;
    }
    this.fresh = this.fresh.slice(lines.length); // câu tới trong lúc chờ để lại lần sau
    await this.send(this.latest);
    return true;
  }

  private async send(summary: Summary): Promise<void> {
    try {
      await this.deps.publish(summary);
    } catch (error) {
      this.deps.log?.('Không gửi được tóm tắt', error);
    }
  }

  private now(): number {
    return this.deps.now?.() ?? Date.now();
  }
}
