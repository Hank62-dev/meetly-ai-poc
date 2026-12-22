import { z } from 'zod';

/** Trình duyệt báo đã nhận một câu cuối, để agent đo độ trễ bằng đồng hồ của chính nó. */
export const ACK_TOPIC = 'ai.ack';

export const ackSchema = z.object({
  v: z.literal(1),
  segmentId: z.string().min(1),
  kind: z.enum(['caption', 'translation']),
});
export type Ack = z.infer<typeof ackSchema>;

export function parseAck(json: string): Ack | null {
  try {
    return ackSchema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}
