import { useParticipants } from '@livekit/components-react'
import { HAND_ATTRIBUTE } from '@poc/protocol'
import { Emoji } from '@/shared/ui/Emoji'

/** Ai giơ trước đứng trước, để chủ phòng gọi theo thứ tự. */
export function RaisedHands() {
  const raised = useParticipants()
    .filter((p) => p.attributes[HAND_ATTRIBUTE])
    .sort((a, b) => Number(a.attributes[HAND_ATTRIBUTE]) - Number(b.attributes[HAND_ATTRIBUTE]))
  const names = raised.map((p) => (p.isLocal ? 'Bạn' : p.name || p.identity))

  return (
    <p className="raised" role="status" title={names.join(', ')} hidden={!raised.length}>
      {raised.length > 0 && <><Emoji char="✋" /> <span>{names[0]}</span>{names.length > 1 && ` +${names.length - 1}`}<span className="sr-only"> đang giơ tay</span></>}
    </p>
  )
}
