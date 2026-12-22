import { useParticipantAttribute, useRemoteParticipants } from '@livekit/components-react'
import { STT_STATUS_ATTRIBUTE, type Transcript } from '@poc/protocol'
import type { Participant } from 'livekit-client'
import { ArrowDown, Captions, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { TranscriptLine, translationKey, useTranscriptLog, useTranslations } from '@/entities/transcript'
import { LanguagePicker, type LanguageChoice } from '@/features/choose-language'
import { DownloadTranscript } from '@/features/export-transcript'
import { recall, remember } from '@/shared/lib/storage'

/** Luôn được gắn kể cả khi ẩn, để không mất phụ đề trong lúc đóng khung. */
export function AiPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const log = useTranscriptLog()
  const translations = useTranslations()
  const [language, setLanguage] = useState<LanguageChoice>(() => (recall('language') || 'off') as LanguageChoice)
  const [pickerError, setPickerError] = useState(false)
  const [following, setFollowing] = useState(true)
  const agent = useRemoteParticipants().find((p) => p.isAgent)
  const list = useRef<HTMLOListElement>(null)

  // Chỉ tự cuộn khi người dùng đang ở cuối, không giật họ lên lúc đang đọc lại.
  useEffect(() => {
    if (following && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [log, translations, following, open])

  const translationOf = (line: Transcript) => translations.get(translationKey(line.segmentId, language))

  return (
    <aside className="ai-panel card" aria-label="Phụ đề trực tiếp" hidden={!open}>
      <header className="panel-header">
        <div className="panel-title">
          <h2>Phụ đề</h2>
          <p className={agent ? 'live-dot' : 'live-dot waiting'} role="status">
            {agent ? 'Trợ lý đang nghe' : 'Đang mời trợ lý vào phòng…'}
          </p>
        </div>
        <DownloadTranscript lines={log} translationOf={(line) => translationOf(line)?.text} />
        <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Ẩn phụ đề">
          <X aria-hidden="true" />
        </button>
      </header>
      <LanguagePicker
        value={language}
        onChange={(next) => { setLanguage(next); remember('language', next) }}
        onError={setPickerError}
      />
      {pickerError && <p className="panel-warning" role="alert">Chưa đổi được ngôn ngữ dịch. Thử chọn lại.</p>}
      {agent && <SttWarning agent={agent} />}

      {log.length === 0 ? (
        <div className="panel-empty">
          <Captions aria-hidden="true" />
          <p>Bật mic và nói, lời của mọi người sẽ hiện ở đây.</p>
        </div>
      ) : (
        <ol
          ref={list}
          onScroll={(e) => {
            const el = e.currentTarget
            setFollowing(el.scrollHeight - el.scrollTop - el.clientHeight < 40)
          }}
        >
          {log.map((line, i) => (
            <TranscriptLine
              key={line.segmentId}
              line={line}
              translation={translationOf(line)}
              continued={log[i - 1]?.speakerIdentity === line.speakerIdentity}
            />
          ))}
        </ol>
      )}
      {!following && log.length > 0 && (
        <button type="button" className="btn btn-primary jump" onClick={() => setFollowing(true)}>
          <ArrowDown aria-hidden="true" />
          Câu mới nhất
        </button>
      )}
    </aside>
  )
}

function SttWarning({ agent }: { agent: Participant }) {
  const status = useParticipantAttribute(STT_STATUS_ATTRIBUTE, { participant: agent })
  if (status !== 'error') return null
  return <p className="panel-warning" role="alert">Phụ đề đang gặp lỗi. Thử tắt rồi bật lại mic.</p>
}
