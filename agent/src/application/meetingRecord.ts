import { isAssignee, type History, type Summary, type TargetLanguage, type Transcript, type Translation } from '@poc/protocol';

/** Nói lại một câu cho dễ hiểu. `context` là vài câu ngay trước đó. */
export type Explainer = (line: Transcript, context: Transcript[], target: TargetLanguage) => Promise<string>;

type Response = { name: string; accepted: boolean };

const MAX_LINES = 200;
const CONTEXT_LINES = 5;
const ASKS_PER_MINUTE = 10;

/** Những gì agent còn giữ của buổi họp. Chỉ trong bộ nhớ: agent rời phòng là hết. */
export class MeetingRecord {
  private lines: Transcript[] = [];
  private readonly translations = new Map<string, Translation>();
  private summary: Summary | null = null;
  private readonly responses = new Map<string, Response>();
  private readonly confused = new Map<string, Set<string>>();
  private readonly explanations = new Map<string, Promise<string>>();
  private readonly asks = new Map<string, number[]>();
  private readonly explainer: Explainer | null;
  private readonly now: () => number;

  constructor(explainer: Explainer | null, now: () => number = Date.now) {
    this.explainer = explainer;
    this.now = now;
  }

  addLine(line: Transcript): void {
    if (!line.isFinal) return;
    this.lines = [...this.lines, line].slice(-MAX_LINES);
  }

  addTranslation(translation: Translation): void {
    if (translation.text) this.translations.set(`${translation.segmentId}:${translation.lang}`, translation);
  }

  /** Nhớ bản tóm tắt mới và trả về bản kèm ai đã nhận việc nào. */
  setSummary(summary: Summary): Summary {
    this.summary = summary;
    return this.decorate(summary);
  }

  history(): History {
    const kept = new Set(this.lines.map((l) => l.segmentId));
    return {
      v: 1,
      lines: this.lines,
      translations: [...this.translations.values()].filter((t) => kept.has(t.segmentId)),
      summary: this.summary && this.decorate(this.summary),
    };
  }

  /** Chỉ người được giao (hoặc ai cũng được nếu chưa rõ) mới trả lời. Trả về bản tóm tắt mới để gửi lại. */
  respond(task: string, name: string, accepted: boolean): Summary | null {
    const item = this.summary?.actionItems.find((a) => key(a.task) === key(task));
    if (!item || (item.assignee && !isAssignee(item.assignee, name))) return null;
    // Việc chưa rõ ai thì "không phải của tôi" không nói lên điều gì.
    if (!item.assignee && !accepted) return null;
    this.responses.set(key(task), { name, accepted });
    return this.decorate(this.summary!);
  }

  /** null: không có câu đó, hỏi quá nhiều, hoặc model lỗi. `count` là số người khác nhau đã hỏi. */
  async explain(segmentId: string, target: TargetLanguage, identity: string) {
    const index = this.lines.findIndex((l) => l.segmentId === segmentId);
    const line = this.lines[index];
    if (!line || !this.explainer || line.speakerIdentity === identity) return null;
    const recent = (this.asks.get(identity) ?? []).filter((at) => this.now() - at < 60_000);
    if (recent.length >= ASKS_PER_MINUTE) return null;
    this.asks.set(identity, [...recent, this.now()]);

    const cacheKey = `${segmentId}:${target}`;
    let pending = this.explanations.get(cacheKey);
    if (!pending) {
      pending = this.explainer(line, this.lines.slice(Math.max(0, index - CONTEXT_LINES), index), target);
      this.explanations.set(cacheKey, pending);
      pending.catch(() => this.explanations.delete(cacheKey)); // lỗi thì lần sau thử lại
    }
    const text = await pending;

    const who = this.confused.get(segmentId) ?? new Set<string>();
    const isNew = !who.has(identity);
    this.confused.set(segmentId, who.add(identity));
    return { text, line, count: who.size, isNew };
  }

  private decorate(summary: Summary): Summary {
    return {
      ...summary,
      actionItems: summary.actionItems.map((item) => {
        const response = this.responses.get(key(item.task));
        return response ? { ...item, response } : item;
      }),
    };
  }
}

const key = (task: string) => task.normalize('NFC').toLocaleLowerCase('vi').replace(/[\s.]+/g, ' ').trim();
