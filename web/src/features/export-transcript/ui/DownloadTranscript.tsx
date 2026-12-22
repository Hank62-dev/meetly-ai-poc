import type { Transcript } from '@poc/protocol'
import { Download } from 'lucide-react'

type Props = { lines: Transcript[]; translationOf: (line: Transcript) => string | null | undefined }

export function DownloadTranscript({ lines, translationOf }: Props) {
  function download() {
    const text = lines
      .filter((line) => line.isFinal)
      .map((line) => {
        const time = new Date(line.spokenAt).toLocaleTimeString('vi-VN')
        const translation = translationOf(line)
        return `[${time}] ${line.speakerName}: ${line.text}${translation ? `\n    → ${translation}` : ''}`
      })
      .join('\n')
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `meetly-bien-ban-${new Date().toISOString().slice(0, 10)}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button
      type="button"
      className="btn btn-ghost btn-icon"
      onClick={download}
      disabled={!lines.some((line) => line.isFinal)}
      aria-label="Tải biên bản"
      title="Tải biên bản (tối đa 200 câu gần nhất)"
    >
      <Download aria-hidden="true" />
    </button>
  )
}
