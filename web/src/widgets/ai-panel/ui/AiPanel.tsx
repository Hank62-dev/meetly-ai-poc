import { useParticipantAttribute, useRemoteParticipants } from '@livekit/components-react'
import { STT_STATUS_ATTRIBUTE } from '@poc/protocol'
import type { Participant } from 'livekit-client'
import { useEffect, useRef, useState } from 'react'
import { TranscriptLine, translationKey, useTranscriptLog, useTranslations } from '@/entities/transcript'
import { LanguagePicker, type LanguageChoice } from '@/features/choose-language'

export function AiPanel() {
  const log = useTranscriptLog()
  const translations = useTranslations()
  const [language, setLanguage] = useState<LanguageChoice>('off')
  const [pickerError, setPickerError] = useState(false)
  const agent = useRemoteParticipants().find((p) => p.isAgent)
  const list = useRef<HTMLOListElement>(null)
  const follow = useRef(true)

  // Chỉ tự cuộn khi người dùng đang ở cuối, không giật họ lên lúc đang đọc lại.
  useEffect(() => {
    if (follow.current && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [log, translations])

  return (
    <aside className="ai-panel" aria-label="Phụ đề trực tiếp">
      <header className="panel-header">
        <h2>Phụ đề</h2>
        <LanguagePicker
          value={language}
          onChange={(next) => { setLanguage(next); setPickerError(false) }}
          onError={() => setPickerError(true)}
        />
      </header>
      {pickerError && <p className="panel-status" role="alert">Chưa đổi được ngôn ngữ dịch. Thử chọn lại.</p>}
      {agent ? <SttWarning agent={agent} /> : <p className="panel-status" role="status">Trợ lý chưa vào phòng.</p>}
      {agent && log.length === 0 && <p className="panel-empty">Lời nói sẽ hiện ở đây khi có người bật mic và nói.</p>}
      <ol
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
      >
        {log.map((line) => (
          <TranscriptLine
            key={line.segmentId}
            line={line}
            translation={translations.get(translationKey(line.segmentId, language))}
          />
        ))}
      </ol>
    </aside>
  )
}

function SttWarning({ agent }: { agent: Participant }) {
  const status = useParticipantAttribute(STT_STATUS_ATTRIBUTE, { participant: agent })
  if (status !== 'error') return null
  return <p className="panel-status" role="alert">Phụ đề đang gặp lỗi. Thử tắt rồi bật lại mic.</p>
}
