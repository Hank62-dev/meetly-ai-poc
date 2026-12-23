import { z } from 'zod';

export const SUMMARY_TOPIC = 'ai.summary';
/** RPC người trong phòng gọi agent để tóm tắt ngay. */
export const SUMMARIZE_RPC = 'ai.summarize';

export const summarySchema = z.object({
  v: z.literal(1),
  generatedAt: z.number(),
  keyPoints: z.array(z.string()),
  actionItems: z.array(z.object({
    assignee: z.string().nullable(),
    task: z.string(),
    /** Người được giao đã bấm nhận hay báo không phải của mình. */
    response: z.object({ name: z.string(), accepted: z.boolean() }).optional(),
  })),
  upToSegmentId: z.string(),
});
export type Summary = z.infer<typeof summarySchema>;

/** Agent trả lời RPC: đã gửi tóm tắt, chưa có gì để tóm tắt, hoặc gọi model lỗi. */
export const summarizeReplySchema = z.enum(['ok', 'empty', 'error']);
export type SummarizeReply = z.infer<typeof summarizeReplySchema>;

export function parseSummary(json: string): Summary | null {
  try {
    return summarySchema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}
