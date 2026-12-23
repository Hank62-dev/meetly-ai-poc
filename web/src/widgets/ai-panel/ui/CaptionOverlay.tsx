import type { Transcript, Translation } from '@poc/protocol'
import { useEffect, useState } from 'react'

const SHOW_MS = 6000

/** Phụ đề nổi trên video khi khung bên đang đóng, để vẫn theo kịp cuộc nói chuyện. */
export function CaptionOverlay({ line, translation }: { line: Transcript; translation?: Translation }) {
  // Lúc mở ra mà câu đã cũ thì không hiện lại.
  const [expired, setExpired] = useState('')
  const key = `${line.segmentId}:${line.text}:${translation?.text ?? ''}`

  useEffect(() => {
    const timer = setTimeout(() => setExpired(key), SHOW_MS)
    return () => clearTimeout(timer)
  }, [key])

  if (expired === key) return null
  return (
    <div className="caption-overlay" aria-hidden="true">
      <strong>{line.speakerName}</strong>
      <span lang={line.lang}>{line.text}</span>
      {translation?.text && <em lang={translation.lang}>{translation.text}</em>}
    </div>
  )
}
