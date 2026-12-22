import { useParticipantAttribute, useRemoteParticipants } from '@livekit/components-react'
import { STT_STATUS_ATTRIBUTE, type Transcript } from '@poc/protocol'
import type { Participant } from 'livekit-client'
import { ArrowDown, Captions, Sparkles, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { SummaryView, useSummary } from '@/entities/summary'
import { TranscriptLine, translationKey, useTranscriptLog, useTranslations } from '@/entities/transcript'
import { LanguagePicker, type LanguageChoice } from '@/features/choose-language'
import { DownloadTranscript } from '@/features/export-transcript'
import { SummarizeButton } from '@/features/request-summary'
import { useShortcut } from '@/shared/lib/useShortcut'
import { recall, remember } from '@/shared/lib/storage'

const TABS = [{ id: 'captions', label: 'Phụ đề' }, { id: 'summary', label: 'Tóm tắt' }] as const

/** Luôn được gắn kể cả khi ẩn, để không mất phụ đề trong lúc đóng khung. */
export function AiPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const log = useTranscriptLog()
  const summary = useSummary()
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('captions')
  const translations = useTranslations()
  const [language, setLanguage] = useState<LanguageChoice>(() => (recall('language') || 'off') as LanguageChoice)
  const [pickerError, setPickerError] = useState(false)
  const [following, setFollowing] = useState(true)
  const agent = useRemoteParticipants().find((p) => p.isAgent)
  const list = useRef<HTMLOListElement>(null)

  // Chỉ tự cuộn khi người dùng đang ở cuối, không giật họ lên lúc đang đọc lại.
  useEffect(() => {
    if (following && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [log, translations, following, open, tab])

  useShortcut('t', () => { if (open) setTab((current) => (current === 'captions' ? 'summary' : 'captions')) })

  const translationOf = (line: Transcript) => translations.get(translationKey(line.segmentId, language))

  return (
    <aside className="ai-panel card" aria-label="Phụ đề và tóm tắt" hidden={!open}>
      <header className="panel-header">
        <div className="panel-title">
          <div className="tabs" role="tablist">
            {TABS.map(({ id, label }) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} aria-keyshortcuts="T" title="Đổi tab (T)" onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
          <p className={agent ? 'live-dot' : 'live-dot waiting'} role="status">
            {agent ? 'Trợ lý đang nghe' : 'Đang mời trợ lý vào phòng…'}
          </p>
        </div>
        <DownloadTranscript lines={log} translationOf={(line) => translationOf(line)?.text} summary={summary} />
        <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Ẩn phụ đề">
          <X aria-hidden="true" />
        </button>
      </header>
      {tab === 'summary' ? (
        <>
          {summary ? <SummaryView summary={summary} /> : (
            <div className="panel-empty">
              <Sparkles aria-hidden="true" />
              <p>Trợ lý tự tóm tắt sau mỗi 3 phút trò chuyện. Cần ngay thì bấm nút bên dưới.</p>
            </div>
          )}
          <SummarizeButton agentIdentity={agent?.identity} />
        </>
      ) : (
        <>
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
        </>
      )}
    </aside>
  )
}

function SttWarning({ agent }: { agent: Participant }) {
  const status = useParticipantAttribute(STT_STATUS_ATTRIBUTE, { participant: agent })
  if (status !== 'error') return null
  return <p className="panel-warning" role="alert">Phụ đề đang gặp lỗi. Thử tắt rồi bật lại mic.</p>
}
