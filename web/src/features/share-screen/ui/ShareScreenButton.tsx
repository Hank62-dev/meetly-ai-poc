import { useRoomContext, useTrackToggle } from '@livekit/components-react'
import { RoomEvent, Track, type Participant, type TrackPublication } from 'livekit-client'
import { useEffect } from 'react'
import { ScreenShare, ScreenShareOff } from '@/shared/ui/icons'

export function ShareScreenButton() {
  const { enabled, pending, toggle } = useTrackToggle({ source: Track.Source.ScreenShare, captureOptions: { audio: true } })
  const room = useRoomContext()
  useEffect(() => {
    const stop = (publication: TrackPublication, participant: Participant) => {
      if (participant.isLocal && publication.source === Track.Source.ScreenShare) void room.localParticipant.setScreenShareEnabled(false)
    }
    room.on(RoomEvent.TrackMuted, stop)
    return () => void room.off(RoomEvent.TrackMuted, stop)
  }, [room])

  // Trình duyệt điện thoại không chia sẻ được màn hình.
  if (!navigator.mediaDevices?.getDisplayMedia) return null
  const Icon = enabled ? ScreenShareOff : ScreenShare

  return (
    <button
      type="button"
      className={enabled ? 'round round-active' : 'round'}
      // Bấm Hủy ở hộp chọn màn hình không phải lỗi.
      onClick={() => void Promise.resolve(toggle()).catch(() => {})}
      disabled={pending}
      aria-pressed={enabled}
      aria-label="Chia sẻ màn hình"
      title={enabled ? 'Dừng chia sẻ màn hình' : 'Chia sẻ màn hình'}
    >
      <Icon aria-hidden="true" />
    </button>
  )
}
