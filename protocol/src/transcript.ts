import { z } from 'zod';

/** Tên để gọi agent đích danh. API (.NET) dùng cùng giá trị trong TokenEndpoint.cs. */
export const AGENT_NAME = 'meetly-poc';
export const TRANSCRIPT_TOPIC = 'ai.transcript';
/** Attribute của agent: "error" khi không tạo được phụ đề cho ai đó, rỗng khi bình thường. */
export const STT_STATUS_ATTRIBUTE = 'ai.stt';

export const transcriptSchema = z.object({
  v: z.literal(1),
  segmentId: z.string().min(1),
  speakerIdentity: z.string().min(1),
  speakerName: z.string(),
  text: z.string().min(1),
  lang: z.string(),
  isFinal: z.boolean(),
  /** Mốc bắt đầu câu, epoch mili giây. */
  spokenAt: z.number(),
});

export type Transcript = z.infer<typeof transcriptSchema>;

export function parseTranscript(json: string): Transcript | null {
  try {
    return transcriptSchema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}

/** Attribute người nói tự đặt: "on" thì agent mới nghe và tạo phụ đề cho người đó. */
export const CAPTIONS_ATTRIBUTE = 'ai.captions';
