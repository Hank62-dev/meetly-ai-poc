import { isTrackReference, useIsMuted, useParticipantAttribute, useIsSpeaking, useTrackRefContext, VideoTrack } from '@livekit/components-react'
import { CAPTIONS_ATTRIBUTE, FILTER_ATTRIBUTE, HAND_ATTRIBUTE } from '@poc/protocol'
import { Track } from 'livekit-client'
import { use } from 'react'
import { Emoji } from '@/shared/ui/Emoji'
import { Captions, MicOff, Pin, PinOff } from '@/shared/ui/icons'
import { Pins, tileKey } from '../model/pins'

export function ParticipantCard() {
  const trackRef = useTrackRefContext()
  const { participant } = trackRef
  const speaking = useIsSpeaking(participant)
  const muted = useIsMuted({ participant, source: Track.Source.Microphone })
  const cameraOff = useIsMuted({ participant, source: Track.Source.Camera })
  const captioned = useParticipantAttribute(CAPTIONS_ATTRIBUTE, { participant }) === 'on'
  const filter = useParticipantAttribute(FILTER_ATTRIBUTE, { participant })
  const hand = useParticipantAttribute(HAND_ATTRIBUTE, { participant })
  const name = participant.name || participant.identity
  const { pinned, toggle } = use(Pins)
  const key = tileKey(trackRef)
  const isPinned = pinned.includes(key)
  const owner = trackRef.source === Track.Source.ScreenShare ? `màn hình của ${name}` : name
  const pin = (
    <button
      type="button"
      className="tile-pin"
      onClick={() => toggle(key)}
      // Bấm nhanh hai lần vào nút không tính là bấm đúp vào ô.
      onDoubleClick={(e) => e.stopPropagation()}
      aria-pressed={isPinned}
      aria-label={`${isPinned ? 'Bỏ ghim' : 'Ghim'} ${owner}`}
      title={isPinned ? 'Bỏ ghim' : 'Ghim'}
    >
      {isPinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
    </button>
  )

  if (trackRef.source === Track.Source.ScreenShare && isTrackReference(trackRef)) {
    return (
      <div className="tile tile-screen" data-pinned={isPinned} onDoubleClick={() => toggle(key)}>
        {pin}
        <VideoTrack trackRef={trackRef} />
        <p className="tile-name">Màn hình của {participant.isLocal ? 'bạn' : name}</p>
      </div>
    )
  }

  return (
    <div className="tile" data-speaking={speaking} data-local={participant.isLocal} data-filter={filter || undefined} data-hand={Boolean(hand)} data-pinned={isPinned} onDoubleClick={() => toggle(key)}>
      {pin}
      {isTrackReference(trackRef) && !cameraOff
        ? <VideoTrack trackRef={trackRef} />
        : <span className="avatar avatar-lg" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>}
      {hand && <span className="tile-hand" role="img" aria-label={`${name} đang giơ tay`}><Emoji char="✋" /></span>}
      <p className="tile-name">
        {muted && <MicOff aria-label="Đang tắt mic" />}
        {name}
        {participant.isLocal && ' (bạn)'}
        {captioned && <Captions className="tile-captioned" aria-label="Đang bật phụ đề" />}
      </p>
    </div>
  )
}
