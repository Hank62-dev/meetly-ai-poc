import { useRoomContext } from '@livekit/components-react'
import { REACTION_TOPIC, REACTIONS, type Reaction } from '@poc/protocol'
import { SmilePlus } from '@/shared/ui/icons'
import { Emoji } from '@/shared/ui/Emoji'
import { listeners } from '../model/local'

export function ReactionButton() {
  const room = useRoomContext()

  function react(emoji: Reaction) {
    listeners.forEach((show) => show(emoji))
    void room.localParticipant.sendText(emoji, { topic: REACTION_TOPIC }).catch(() => {})
  }

  return (
    <>
      <button type="button" className="round" popoverTarget="reactions" aria-label="Thả biểu tượng" title="Thả biểu tượng">
        <SmilePlus aria-hidden="true" />
      </button>
      <div id="reactions" popover="auto" className="card popover reaction-picker">
        {REACTIONS.map((emoji) => (
          <button key={emoji} type="button" onClick={() => react(emoji)} aria-label={`Thả ${emoji}`}><Emoji char={emoji} /></button>
        ))}
      </div>
    </>
  )
}
