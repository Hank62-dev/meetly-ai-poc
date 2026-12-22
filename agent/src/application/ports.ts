export type SttEvent = { type: 'interim' | 'final'; text: string; lang: string } | { type: 'end' };

/** Một phiên nhận dạng cho một mic. Frame là kiểu âm thanh của hạ tầng. */
export interface SttStream<Frame> {
  push(frame: Frame): void;
  /** Hết âm thanh: trả nốt kết quả rồi kết thúc `events`. */
  end(): void;
  close(): void;
  events: AsyncIterable<SttEvent>;
}

export interface AudioSource<Frame> {
  frames: AsyncIterable<Frame>;
  cancel(): void;
}

export type Speaker = { identity: string; name: string };
