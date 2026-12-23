import { useRoomContext } from '@livekit/components-react'
import { EXPLAIN_RPC, explainReplySchema, parseWith, type ExplainRequest, type TargetLanguage } from '@poc/protocol'
import { useState } from 'react'
import { toast } from '@/shared/lib/toast'
import { Question } from '@/shared/ui/icons'

type Props = { agent: string; segmentId: string; lang: TargetLanguage }

export function ClarifyButton({ agent, segmentId, lang }: Props) {
  const room = useRoomContext()
  const [answer, setAnswer] = useState<{ lang: TargetLanguage; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function ask() {
    setBusy(true)
    const request: ExplainRequest = { segmentId, lang }
    const call = () =>
      room.localParticipant.performRpc({ destinationIdentity: agent, method: EXPLAIN_RPC, payload: JSON.stringify(request), responseTimeout: 20_000 })
    // Agent bận có thể không kịp đáp. Hỏi lại là an toàn: câu trả lời được nhớ, mỗi người chỉ đếm một lần.
    const reply = await call().catch(call).catch(() => '')
    const text = parseWith(explainReplySchema, reply)?.text
    setBusy(false)
    if (text) setAnswer({ lang, text })
    else toast.error('Chưa giải thích được câu này. Đợi một lát rồi bấm lại.')
  }

  if (answer) return <p className="explained" lang={answer.lang}>{answer.text}</p>
  return (
    <button type="button" className="clarify" onClick={() => void ask()} disabled={busy} title="Người nói chỉ biết có người chưa hiểu, không biết là ai">
      <Question aria-hidden="true" />
      {busy ? 'Đang giải thích…' : 'Chưa hiểu'}
    </button>
  )
}
