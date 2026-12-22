import { useRoomContext } from '@livekit/components-react'
import { SUMMARIZE_RPC, summarizeReplySchema } from '@poc/protocol'
import { Sparkles } from 'lucide-react'
import { useState } from 'react'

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
      const reply = await room.localParticipant.performRpc({
        destinationIdentity: agentIdentity,
        method: SUMMARIZE_RPC,
        payload: '',
        responseTimeout: 40_000,
      })
      setMessage(MESSAGES[summarizeReplySchema.parse(reply)])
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
