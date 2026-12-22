import { z } from 'zod';

export const TRANSLATION_TOPIC = 'ai.translation';
/** Attribute người xem tự đặt: "vi", "en" hoặc "off". */
export const TRANSLATE_ATTRIBUTE = 'ai.translateTo';

export const targetLanguageSchema = z.enum(['vi', 'en']);
export type TargetLanguage = z.infer<typeof targetLanguageSchema>;

export const translationSchema = z.object({
  v: z.literal(1),
  segmentId: z.string().min(1),
  lang: targetLanguageSchema,
  /** null: không dịch được, người xem chỉ còn câu gốc. */
  text: z.string().min(1).nullable(),
});

export type Translation = z.infer<typeof translationSchema>;

export function parseTranslation(json: string): Translation | null {
  try {
    return translationSchema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}
