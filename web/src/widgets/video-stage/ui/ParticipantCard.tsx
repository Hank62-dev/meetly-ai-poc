import { isTrackReference, useIsMuted, useParticipantAttribute, useIsSpeaking, useTrackRefContext, VideoTrack } from '@livekit/components-react'
import { CAPTIONS_ATTRIBUTE } from '@poc/protocol'
import { Track } from 'livekit-client'
import { Captions, MicOff } from 'lucide-react'

export function ParticipantCard() {
  const trackRef = useTrackRefContext()
  const { participant } = trackRef
  const speaking = useIsSpeaking(participant)
  const muted = useIsMuted({ participant, source: Track.Source.Microphone })
  const cameraOff = useIsMuted({ participant, source: Track.Source.Camera })
  const captioned = useParticipantAttribute(CAPTIONS_ATTRIBUTE, { participant }) === 'on'
  const name = participant.name || participant.identity

  return (
    <div className="tile" data-speaking={speaking} data-local={participant.isLocal}>
      {isTrackReference(trackRef) && !cameraOff
        ? <VideoTrack trackRef={trackRef} />
        : <span className="avatar avatar-lg" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>}
      <p className="tile-name">
        {muted && <MicOff aria-label="Đang tắt mic" />}
        {name}
        {participant.isLocal && ' (bạn)'}
        {captioned && <Captions className="tile-captioned" aria-label="Đang bật phụ đề" />}
      </p>
    </div>
  )
}
