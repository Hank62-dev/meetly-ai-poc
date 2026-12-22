import { useLocalParticipant, useParticipantAttribute } from '@livekit/components-react'
import { HAND_ATTRIBUTE } from '@poc/protocol'
import { Hand } from 'lucide-react'
import { useShortcut } from '@/shared/lib/useShortcut'

export function RaiseHandButton() {
  const { localParticipant } = useLocalParticipant()
  const raised = Boolean(useParticipantAttribute(HAND_ATTRIBUTE, { participant: localParticipant }))
  const toggle = () => void localParticipant.setAttributes({ [HAND_ATTRIBUTE]: raised ? '' : String(Date.now()) }).catch(() => {})
  useShortcut('h', toggle)

  return (
    <button
      type="button"
      className={raised ? 'round round-hand' : 'round'}
      onClick={toggle}
      aria-pressed={raised}
      aria-label="Giơ tay"
      aria-keyshortcuts="H"
      title={`${raised ? 'Hạ tay' : 'Giơ tay'} (H)`}
    >
      <Hand aria-hidden="true" />
    </button>
  )
}
