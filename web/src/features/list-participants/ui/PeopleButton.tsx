import { useIsMuted, useParticipants } from '@livekit/components-react'
import { CAPTIONS_ATTRIBUTE, HAND_ATTRIBUTE } from '@poc/protocol'
import { Track, type Participant } from 'livekit-client'
import type { ReactNode } from 'react'
import { Emoji } from '@/shared/ui/Emoji'
import { Captions, Mic, MicOff, Users, Video, VideoOff, X } from '@/shared/ui/icons'

/** Số người trong phòng; bấm vào thì xem ai đang ở đó. */
type Props = {
  /** Nút thêm cho từng người khác và cho cả phòng (chủ phòng). */
  personActions?: (person: Participant) => ReactNode
  footer?: ReactNode
}

export function PeopleButton({ personActions, footer }: Props) {
  const people = useParticipants().filter((p) => !p.isAgent)

  return (
    <>
      <button type="button" className="people" popoverTarget="people" title="Xem người trong phòng">
        <Users aria-hidden="true" />
        {people.length}
        <span className="sr-only"> người trong phòng, bấm để xem danh sách</span>
      </button>
      <div id="people" popover="auto" className="card popover people-list">
        <header>
          <h2>Trong phòng ({people.length})</h2>
          <button type="button" className="btn btn-ghost btn-icon" popoverTarget="people" popoverTargetAction="hide" aria-label="Đóng">
            <X aria-hidden="true" />
          </button>
        </header>
        <ul>
          {people.map((person) => <Person key={person.identity} person={person} actions={person.isLocal ? null : personActions?.(person)} />)}
        </ul>
        {footer}
      </div>
    </>
  )
}

function Person({ person, actions }: { person: Participant; actions: ReactNode }) {
  const muted = useIsMuted({ participant: person, source: Track.Source.Microphone })
  const cameraOff = useIsMuted({ participant: person, source: Track.Source.Camera })
  const name = person.name || person.identity
  const Audio = muted ? MicOff : Mic
  const Camera = cameraOff ? VideoOff : Video

  return (
    <li>
      <span className="avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
      <span className="person-name">
        {name}{person.isLocal && ' (bạn)'}
        {person.identity.startsWith('h_') && <small>Chủ phòng</small>}
      </span>
      {person.attributes[HAND_ATTRIBUTE] && <span role="img" aria-label="Đang giơ tay"><Emoji char="✋" /></span>}
      {person.attributes[CAPTIONS_ATTRIBUTE] === 'on' && <Captions className="on" role="img" aria-label="Đang bật phụ đề" />}
      <Audio className={muted ? 'off' : undefined} role="img" aria-label={muted ? 'Mic tắt' : 'Mic bật'} />
      <Camera className={cameraOff ? 'off' : undefined} role="img" aria-label={cameraOff ? 'Camera tắt' : 'Camera bật'} />
      {actions}
    </li>
  )
}
