import { useRoomContext } from '@livekit/components-react'
import { Sparkles } from '@/shared/ui/icons'
import { useState } from 'react'
import { requestSummary } from '@/entities/summary'

const MESSAGES = {
  ok: '',
  empty: 'Chưa có câu nào để tóm tắt. Bật mic và nói trước đã.',
  error: 'Chưa tóm tắt được. Đợi một lát rồi thử lại.',
}

export function SummarizeButton({ agentIdentity }: { agentIdentity: string | undefined }) {
  const room = useRoomContext()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function summarize() {
    if (!agentIdentity) return
    setBusy(true)
    setMessage('')
    try {
      setMessage(MESSAGES[await requestSummary(room, agentIdentity)])
    } catch {
      setMessage(MESSAGES.error)
    }
    setBusy(false)
  }

  return (
    <div className="summarize">
      <p role="status">{message}</p>
      <button type="button" className="btn btn-primary" onClick={summarize} disabled={busy || !agentIdentity}>
        <Sparkles aria-hidden="true" />
        {busy ? 'Đang tóm tắt…' : 'Tóm tắt ngay'}
      </button>
    </div>
  )
}
