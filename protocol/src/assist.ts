import { z } from 'zod';
import { summarySchema } from './summary.ts';
import { transcriptSchema } from './transcript.ts';
import { targetLanguageSchema, translationSchema } from './translation.ts';

/** Người vào sau hoặc vừa tải lại trang gọi agent để lấy phần đã nói. Agent gửi về qua HISTORY_TOPIC. */
export const HISTORY_RPC = 'ai.history';
export const HISTORY_TOPIC = 'ai.history';
export const historySchema = z.object({
  v: z.literal(1),
  lines: z.array(transcriptSchema),
  translations: z.array(translationSchema),
  summary: summarySchema.nullable(),
});
export type History = z.infer<typeof historySchema>;

/** "Chưa hiểu": nhờ agent nói lại một câu cho dễ hiểu. */
export const EXPLAIN_RPC = 'ai.explain';
export const explainRequestSchema = z.object({ segmentId: z.string().min(1), lang: targetLanguageSchema });
export type ExplainRequest = z.infer<typeof explainRequestSchema>;
export const explainReplySchema = z.object({ text: z.string().nullable() });

/** Agent báo riêng cho người nói: bao nhiêu người chưa hiểu một câu. Không kèm ai. */
export const CONFUSED_TOPIC = 'ai.confused';
export const confusedSchema = z.object({ v: z.literal(1), segmentId: z.string(), text: z.string(), count: z.number().int().positive() });
export type Confused = z.infer<typeof confusedSchema>;

/** Nhận việc hoặc báo việc đó không phải của mình. */
export const RESPOND_RPC = 'ai.respond';
export const respondRequestSchema = z.object({ task: z.string().min(1), accepted: z.boolean() });
export type RespondRequest = z.infer<typeof respondRequestSchema>;

export function parseWith<T>(schema: z.ZodType<T>, json: string): T | null {
  try {
    return schema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}

/** "Huy" khớp "Võ Gia Huy": tên được giao là một hoặc vài từ liền nhau trong tên hiển thị. */
export function isAssignee(assignee: string, displayName: string): boolean {
  const words = (text: string) => ` ${text.normalize('NFC').toLocaleLowerCase('vi').trim().split(/\s+/).join(' ')} `;
  return words(displayName).includes(words(assignee));
}
