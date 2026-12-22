/** Dấu thanh và chữ đ: có trong tiếng Việt, gần như không có trong tiếng Anh. */
const VIETNAMESE = /[\u0300-\u036fđĐ]/;

export function needsTranslation(text: string, lang: string, target: 'vi' | 'en'): boolean {
  if (text.trim().split(/\s+/).length < 2) return false;
  if (lang !== target) return true;
  // STT chỉ gắn một nhãn cho cả câu. Dấu tiếng Việt cho biết câu trộn.
  const hasVietnamese = VIETNAMESE.test(text.normalize('NFD'));
  return target === 'en' ? hasVietnamese : !hasVietnamese;
}
