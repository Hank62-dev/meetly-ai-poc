export type Segment = { segmentId: string; text: string; lang: string; isFinal: boolean; spokenAt: number; spokeUntil?: number };

/** Ghép các mảnh STT của một người nói thành từng câu. */
export class SegmentAssembler {
  private readonly newId: () => string;
  private readonly now: () => number;
  private id = '';
  private spokenAt = 0;
  private spokeUntil: number | undefined;
  private finals: { text: string; lang: string }[] = [];
  private draft: { text: string; lang: string } | null = null;

  constructor(newId: () => string, now: () => number = Date.now) {
    this.newId = newId;
    this.now = now;
  }

  interim(text: string, lang: string): Segment {
    this.begin();
    this.draft = { text, lang };
    return this.snapshot(false);
  }

  final(text: string, lang: string, endedAt?: number): Segment {
    this.begin();
    this.spokeUntil = endedAt ?? this.spokeUntil;
    this.finals.push({ text, lang });
    this.draft = null;
    return this.snapshot(false);
  }

  /** Dứt câu. Trả null nếu chưa có chữ nào. */
  end(): Segment | null {
    if (!this.id) return null;
    const segment = this.snapshot(true);
    this.id = '';
    this.finals = [];
    this.draft = null;
    this.spokeUntil = undefined;
    return segment;
  }

  private begin() {
    if (this.id) return;
    this.id = this.newId();
    this.spokenAt = this.now();
  }

  private snapshot(isFinal: boolean): Segment {
    const parts = this.draft ? [...this.finals, this.draft] : this.finals;
    const weight = new Map<string, number>();
    for (const p of parts) weight.set(p.lang, (weight.get(p.lang) ?? 0) + p.text.length);
    const lang = [...weight].sort((a, b) => b[1] - a[1])[0]![0];
    return { segmentId: this.id, text: parts.map((p) => p.text).join(' '), lang, isFinal, spokenAt: this.spokenAt, ...(isFinal && this.spokeUntil ? { spokeUntil: this.spokeUntil } : {}) };
  }
}
