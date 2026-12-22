import type { Transcript } from '@poc/protocol'

/** Đọc câu mới nhất của người khác cho trình đọc màn hình. */
export function LiveAnnouncer({ lines, localIdentity }: { lines: Transcript[]; localIdentity: string }) {
  const last = lines.findLast((line) => line.isFinal && line.speakerIdentity !== localIdentity)
  return <p className="sr-only" aria-live="polite">{last && `${last.speakerName}: ${last.text}`}</p>
}
