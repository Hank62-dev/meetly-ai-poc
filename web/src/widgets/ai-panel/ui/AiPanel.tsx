import { useParticipantAttribute, useRemoteParticipants } from '@livekit/components-react'
import { STT_STATUS_ATTRIBUTE } from '@poc/protocol'
import type { Participant } from 'livekit-client'
import { useEffect, useRef } from 'react'
import { TranscriptLine, useTranscriptLog } from '@/entities/transcript'

export function AiPanel() {
  const log = useTranscriptLog()
  const agent = useRemoteParticipants().find((p) => p.isAgent)
  const list = useRef<HTMLOListElement>(null)
  const follow = useRef(true)

  // Chỉ tự cuộn khi người dùng đang ở cuối, không giật họ lên lúc đang đọc lại.
  useEffect(() => {
    if (follow.current && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [log])

  return (
    <aside className="ai-panel" aria-label="Phụ đề trực tiếp">
      <h2>Phụ đề</h2>
      {agent ? <SttWarning agent={agent} /> : <p className="panel-status" role="status">Trợ lý chưa vào phòng.</p>}
      {agent && log.length === 0 && <p className="panel-empty">Lời nói sẽ hiện ở đây khi có người bật mic và nói.</p>}
      <ol
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
      >
        {log.map((line) => <TranscriptLine key={line.segmentId} line={line} />)}
      </ol>
    </aside>
  )
}

function SttWarning({ agent }: { agent: Participant }) {
  const status = useParticipantAttribute(STT_STATUS_ATTRIBUTE, { participant: agent })
  if (status !== 'error') return null
  return <p className="panel-status" role="alert">Phụ đề đang gặp lỗi. Thử tắt rồi bật lại mic.</p>
}
