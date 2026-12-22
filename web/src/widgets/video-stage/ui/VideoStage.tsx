import {
  DisconnectButton,
  GridLayout,
  MediaDeviceMenu,
  ParticipantTile,
  StartAudio,
  TrackToggle,
  useTracks,
} from '@livekit/components-react'
import { Track } from 'livekit-client'

export function VideoStage() {
  const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }], { onlySubscribed: false })

  return (
    <>
      <div className="stage">
        <GridLayout tracks={tracks}>
          <ParticipantTile />
        </GridLayout>
      </div>
      <div className="controls">
        {/* Trình duyệt chặn tự phát tiếng thì nút này hiện ra. */}
        <StartAudio label="Bật tiếng" />
        <div className="lk-button-group">
          <TrackToggle source={Track.Source.Microphone}>Mic</TrackToggle>
          <div className="lk-button-group-menu">
            <MediaDeviceMenu kind="audioinput" aria-label="Chọn mic" />
          </div>
        </div>
        <div className="lk-button-group">
          <TrackToggle source={Track.Source.Camera}>Camera</TrackToggle>
          <div className="lk-button-group-menu">
            <MediaDeviceMenu kind="videoinput" aria-label="Chọn camera" />
          </div>
        </div>
        <DisconnectButton>Rời phòng</DisconnectButton>
      </div>
    </>
  )
}
