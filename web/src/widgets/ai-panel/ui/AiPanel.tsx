import { toast } from '@/shared/lib/toast'
import { useChat, useParticipantAttribute, useRemoteParticipants, useRoomContext } from '@livekit/components-react'
import { STT_STATUS_ATTRIBUTE, type Transcript } from '@poc/protocol'
import type { Participant } from 'livekit-client'
import { ArrowDown, Captions, Sparkles, X } from '@/shared/ui/icons'
import { useEffect, useRef, useState } from 'react'
import { requestSummary, SummaryView, useSummary } from '@/entities/summary'
import { TranscriptLine, translationKey, useTranscriptLog, useTranslations } from '@/entities/transcript'
import { ClarifyButton, useConfusedNotice } from '@/features/ask-clarification'
import { ChatView } from '@/features/chat'
import { awaitsMe, TaskResponse } from '@/features/confirm-task'
import { useHistory } from '@/features/restore-history'
import { AssistantControl, type AssistantAccess } from '@/features/toggle-assistant'
import { LanguagePicker, type LanguageChoice } from '@/features/choose-language'
import { DownloadTranscript } from '@/features/export-transcript'
import { SummarizeButton } from '@/features/request-summary'
import { useShortcut } from '@/shared/lib/useShortcut'
import { recall, remember } from '@/shared/lib/storage'
import { CaptionOverlay } from './CaptionOverlay'
import { ChatToast } from './ChatToast'
import { LiveAnnouncer } from './LiveAnnouncer'

const TABS = [{ id: 'captions', label: 'Phụ đề' }, { id: 'summary', label: 'Tóm tắt' }, { id: 'chat', label: 'Chat' }] as const

/** Luôn được gắn kể cả khi ẩn, để không mất phụ đề trong lúc đóng khung. */
type Props = {
  open: boolean
  onClose: () => void
  onOpen: () => void
  onUnread: (unread: boolean) => void
  /** Báo khi có phụ đề, tóm tắt hoặc chat sẽ mất nếu rời trang. */
  onContent: (hasContent: boolean) => void
  /** Số việc được giao cho mình mà chưa trả lời. */
  onPending: (count: number) => void
  access: AssistantAccess
}

export function AiPanel({ open, onClose, onOpen, onUnread, onContent, onPending, access }: Props) {
  const room = useRoomContext()
  const [log, restoreLog] = useTranscriptLog()
  const [summary, restoreSummary] = useSummary()
  const { chatMessages, send } = useChat()
  const [readCount, setReadCount] = useState(0)
  // Giữ ở đây để đổi tab không mất chữ đang gõ.
  const [draft, setDraft] = useState('')
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('captions')
  const [translations, restoreTranslations] = useTranslations()
  const [language, setLanguage] = useState<LanguageChoice>(() => (recall('language') || 'off') as LanguageChoice)
  const [following, setFollowing] = useState(true)
  const agent = useRemoteParticipants().find((p) => p.isAgent)
  const list = useRef<HTMLOListElement>(null)
  useConfusedNotice()
  useHistory(agent?.identity, (history) => {
    restoreLog(history.lines)
    restoreTranslations(history.translations)
    if (history.summary) restoreSummary(history.summary)
  })
  const myName = room.localParticipant.name ?? ''
  const pending = agent ? (summary?.actionItems.filter((item) => awaitsMe(item, myName)).length ?? 0) : 0
  useEffect(() => onPending(pending), [pending, onPending])

  // Chỉ tự cuộn khi người dùng đang ở cuối, không giật họ lên lúc đang đọc lại.
  useEffect(() => {
    if (following && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [log, translations, following, open, tab])

  useShortcut('t', () => {
    if (open) setTab((current) => TABS[(TABS.findIndex((t) => t.id === current) + 1) % TABS.length]!.id)
  })

  // Đang xem tab chat thì coi như đã đọc hết.
  const reading = open && tab === 'chat'
  if (reading && readCount !== chatMessages.length) setReadCount(chatMessages.length)
  const unread = !reading && chatMessages.slice(readCount).some((m) => !m.from?.isLocal)
  useEffect(() => onUnread(unread), [unread, onUnread])

  const [dismissed, setDismissed] = useState('')
  const latest = reading ? undefined : chatMessages.slice(readCount).findLast((m) => !m.from?.isLocal)

  const hasContent = Boolean(summary) || chatMessages.length > 0 || log.some((line) => line.isFinal)
  useEffect(() => {
    onContent(hasContent)
    if (!hasContent) return
    // Tải lại hoặc đóng tab thì trình duyệt hỏi lại.
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasContent, onContent])

  const translationOf = (line: Transcript) => translations.get(translationKey(line.segmentId, language))

  const lastLine = log.at(-1)

  return (
    <>
      {!open && lastLine && <CaptionOverlay line={lastLine} translation={translationOf(lastLine)} />}
      {latest && latest.id !== dismissed && (
        <ChatToast message={latest} onOpen={() => { setTab('chat'); onOpen() }} onDismiss={() => setDismissed(latest.id)} />
      )}
      <aside className="ai-panel card" aria-label="Phụ đề, tóm tắt và chat" hidden={!open}>
        <LiveAnnouncer lines={log} localIdentity={room.localParticipant.identity} />
        <header className="panel-header">
          <div className="panel-title">
            <div className="tabs" role="tablist">
              {TABS.map(({ id, label }) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} aria-keyshortcuts="T" title="Đổi tab (T)" onClick={() => setTab(id)}>
                  {label}
                  {id === 'chat' && unread && <i className="unread" aria-label="có tin mới" />}
                </button>
              ))}
            </div>
            <p className={agent ? 'live-dot' : 'live-dot waiting'} role="status">
              {agent ? 'Trợ lý đã vào phòng' : 'Chưa có trợ lý'}
            </p>
          </div>
          <DownloadTranscript lines={log} translationOf={(line) => translationOf(line)?.text} summary={summary} />
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Ẩn bảng bên">
            <X aria-hidden="true" />
          </button>
        </header>
        {/* Chỉ ẩn ở tab chat, không tháo ra, để trạng thái đang mời không bị mất. */}
        <div hidden={tab === 'chat'}>
          <AssistantControl
            {...access}
            present={Boolean(agent)}
            beforeRemove={async () => agent && (await requestSummary(room, agent.identity, true))}
          />
        </div>
        {tab === 'chat' ? (
          <ChatView messages={chatMessages} send={send} draft={draft} onDraft={setDraft} />
        ) : tab === 'summary' ? (
          <>
            {summary ? <SummaryView summary={summary} renderAction={agent && ((item) => <TaskResponse agent={agent.identity} item={item} />)} /> : (
              <div className="panel-empty">
                <Sparkles aria-hidden="true" />
                <p>Khi có trợ lý, phần trò chuyện được tóm tắt sau mỗi 3 phút, hoặc khi bạn bấm nút bên dưới.</p>
              </div>
            )}
            <SummarizeButton agentIdentity={agent?.identity} />
          </>
        ) : (
          <>
            <LanguagePicker
              value={language}
              onChange={(next) => { setLanguage(next); remember('language', next) }}
              onError={(failed) => { if (failed) toast.error('Chưa đổi được ngôn ngữ dịch. Thử chọn lại.') }}
            />
            {agent && <SttWarning agent={agent} />}

            {log.length === 0 ? (
              <div className="panel-empty">
                <Captions aria-hidden="true" />
                {agent
              ? <p>Bấm nút <strong>Phụ đề</strong> ở thanh dưới rồi nói. Chỉ lời của người đã bật mới hiện ở đây.</p>
              : <p>Phụ đề sẽ dùng được sau khi trợ lý vào phòng.</p>}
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
                  >
                    {/* Câu một hai tiếng ("Ừ.", "Ok nhé.") không có gì để giải thích. */}
                    {agent && line.isFinal && line.speakerIdentity !== room.localParticipant.identity && line.text.trim().split(/\s+/).length > 2 && (
                      // Chưa chọn ngôn ngữ dịch thì giải thích bằng chính tiếng của câu đó.
                      <ClarifyButton agent={agent.identity} segmentId={line.segmentId} lang={language !== 'off' ? language : line.lang.startsWith('en') ? 'en' : 'vi'} />
                    )}
                  </TranscriptLine>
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
    </>
  )
}

function SttWarning({ agent }: { agent: Participant }) {
  const status = useParticipantAttribute(STT_STATUS_ATTRIBUTE, { participant: agent })
  if (status !== 'error') return null
  return <p className="panel-warning" role="alert">Phụ đề đang gặp lỗi. Thử tắt rồi bật lại mic.</p>
}
