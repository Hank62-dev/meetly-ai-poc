import type { Transcript } from './transcript.ts';

const MAX_LINES = 200;

/** Thay bản tạm cùng segmentId, giữ thứ tự theo lúc bắt đầu nói. */
export function upsertTranscript(log: readonly Transcript[], next: Transcript): Transcript[] {
  const current = log.find((l) => l.segmentId === next.segmentId);
  // Mỗi bản là một stream riêng nên bản tạm có thể tới sau bản cuối.
  if (current?.isFinal && !next.isFinal) return [...log];
  return [...log.filter((l) => l !== current), next].sort((a, b) => a.spokenAt - b.spokenAt).slice(-MAX_LINES);
}
