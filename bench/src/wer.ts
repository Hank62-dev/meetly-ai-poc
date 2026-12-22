// Word error rate. Tiếng Việt tách theo âm tiết.
export const words = (text: string): string[] =>
  text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

export function wordErrors(reference: string, hypothesis: string): { errors: number; total: number } {
  const ref = words(reference);
  const hyp = words(hypothesis);
  let prev = Array.from({ length: hyp.length + 1 }, (_, i) => i);
  for (let i = 1; i <= ref.length; i++) {
    const row = [i];
    for (let j = 1; j <= hyp.length; j++) {
      const substitute = prev[j - 1]! + (ref[i - 1] === hyp[j - 1] ? 0 : 1);
      row.push(Math.min(substitute, prev[j]! + 1, row[j - 1]! + 1));
    }
    prev = row;
  }
  return { errors: prev[hyp.length]!, total: ref.length };
}
