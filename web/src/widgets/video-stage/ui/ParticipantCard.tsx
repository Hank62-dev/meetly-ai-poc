import { isTrackReference, useIsMuted, useParticipantAttribute, useIsSpeaking, useTrackRefContext, VideoTrack } from '@livekit/components-react'
import { CAPTIONS_ATTRIBUTE, FILTER_ATTRIBUTE, HAND_ATTRIBUTE } from '@poc/protocol'
import { Track } from 'livekit-client'
import { Emoji } from '@/shared/ui/Emoji'
import { Captions, MicOff } from '@/shared/ui/icons'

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

  if (trackRef.source === Track.Source.ScreenShare && isTrackReference(trackRef)) {
    return (
      <div className="tile tile-screen">
        <VideoTrack trackRef={trackRef} />
        <p className="tile-name">Màn hình của {participant.isLocal ? 'bạn' : name}</p>
      </div>
    )
  }

  return (
    <div className="tile" data-speaking={speaking} data-local={participant.isLocal} data-filter={filter || undefined} data-hand={Boolean(hand)}>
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
