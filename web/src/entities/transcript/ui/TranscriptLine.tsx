import type { Transcript, Translation } from '@poc/protocol'
import type { ReactNode } from 'react'

const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })

type Props = { line: Transcript; translation?: Translation; continued?: boolean; children?: ReactNode }

export function TranscriptLine({ line, translation, continued, children }: Props) {
  return (
    <li className={`line${line.isFinal ? '' : ' line-draft'}${continued ? ' line-continued' : ''}`}>
      <span className="avatar" aria-hidden="true">{line.speakerName.charAt(0).toUpperCase()}</span>
      <div>
        <p className="line-meta">
          <strong>{line.speakerName}</strong>
          <time dateTime={new Date(line.spokenAt).toISOString()}>{time.format(line.spokenAt)}</time>
        </p>
        <p className="line-text" lang={line.lang}>{line.text}</p>
        {translation && (translation.text
          ? <p className="translation" lang={translation.lang}>{translation.text}</p>
          : <p className="line-failed">Không dịch được câu này.</p>)}
        {children}
      </div>
    </li>
  )
}
