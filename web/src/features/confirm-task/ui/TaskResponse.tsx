import { useRoomContext } from '@livekit/components-react'
import { isAssignee, RESPOND_RPC, type RespondRequest, type Summary } from '@poc/protocol'
import { useState } from 'react'
import { toast } from '@/shared/lib/toast'

type Item = Summary['actionItems'][number]

export function TaskResponse({ agent, item }: { agent: string; item: Item }) {
  const room = useRoomContext()
  const [busy, setBusy] = useState(false)
  const name = room.localParticipant.name ?? ''
  const mine = item.assignee ? isAssignee(item.assignee, name) : !item.response
  if (!mine) return null

  async function respond(accepted: boolean) {
    setBusy(true)
    const request: RespondRequest = { task: item.task, accepted }
    const reply = await room.localParticipant
      .performRpc({ destinationIdentity: agent, method: RESPOND_RPC, payload: JSON.stringify(request) })
      .catch(() => '')
    setBusy(false)
    if (reply !== 'ok') toast.error('Chưa ghi nhận được. Bấm tóm tắt lại rồi thử.')
  }

  return (
    <div className="task-response">
      {item.response?.accepted !== true && (
        <button type="button" className="btn btn-primary" onClick={() => void respond(true)} disabled={busy}>
          {item.assignee ? 'Nhận việc' : 'Tôi nhận'}
        </button>
      )}
      {item.assignee && item.response?.accepted !== false && (
        <button type="button" className="btn btn-outline" onClick={() => void respond(false)} disabled={busy}>
          Không phải của tôi
        </button>
      )}
    </div>
  )
}
