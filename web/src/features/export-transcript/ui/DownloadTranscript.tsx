import type { Summary, Transcript } from '@poc/protocol'
import { Download } from '@/shared/ui/icons'

type Props = { lines: Transcript[]; translationOf: (line: Transcript) => string | null | undefined; summary: Summary | null }

export function DownloadTranscript({ lines, translationOf, summary }: Props) {
  function download() {
    const text = lines
      .filter((line) => line.isFinal)
      .map((line) => {
        const time = new Date(line.spokenAt).toLocaleTimeString('vi-VN')
        const translation = translationOf(line)
        return `[${time}] ${line.speakerName}: ${line.text}${translation ? `\n    → ${translation}` : ''}`
      })
      .join('\n')
    const head = summary
      ? [
          'Ý CHÍNH',
          ...summary.keyPoints.map((p) => `- ${p}`),
          '',
          'VIỆC CẦN LÀM',
          ...summary.actionItems.map((a) => {
            const status = a.response ? ` (${a.response.name} ${a.response.accepted ? 'đã nhận' : 'báo không phải việc của mình'})` : ''
            return `- ${a.assignee ? `${a.assignee}: ` : ''}${a.task}${status}`
          }),
          '',
          'PHỤ ĐỀ',
          '',
        ].join('\n')
      : ''
    const url = URL.createObjectURL(new Blob([head + text], { type: 'text/plain;charset=utf-8' }))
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
