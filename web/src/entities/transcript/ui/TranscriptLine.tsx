import type { Transcript } from '@poc/protocol'

const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })

export function TranscriptLine({ line }: { line: Transcript }) {
  return (
    <li className={line.isFinal ? 'line' : 'line line-draft'}>
      <p className="line-meta">
        <strong>{line.speakerName}</strong>
        <time dateTime={new Date(line.spokenAt).toISOString()}>{time.format(line.spokenAt)}</time>
      </p>
      <p className="line-text" lang={line.lang}>{line.text}</p>
    </li>
  )
}
