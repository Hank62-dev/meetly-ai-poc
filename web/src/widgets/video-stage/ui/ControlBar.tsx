import { DisconnectButton, MediaDeviceMenu, StartAudio, useTrackToggle } from '@livekit/components-react'
import { Track } from 'livekit-client'
import { Captions, Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react'

export function ControlBar({ captionsOpen, onToggleCaptions }: { captionsOpen: boolean; onToggleCaptions: () => void }) {
  return (
    <div className="control-bar">
      {/* Trình duyệt chặn tự phát tiếng thì nút này hiện ra. */}
      <StartAudio label="Bật tiếng" className="btn btn-primary" />
      <DeviceControl source={Track.Source.Microphone} kind="audioinput" label="Mic" On={Mic} Off={MicOff} />
      <DeviceControl source={Track.Source.Camera} kind="videoinput" label="Camera" On={Video} Off={VideoOff} />
      <button
        type="button"
        className={captionsOpen ? 'round round-active' : 'round'}
        onClick={onToggleCaptions}
        aria-pressed={captionsOpen}
        aria-label="Phụ đề"
        title={captionsOpen ? 'Ẩn phụ đề' : 'Hiện phụ đề'}
      >
        <Captions aria-hidden="true" />
      </button>
      <DisconnectButton className="round round-leave" aria-label="Rời phòng" title="Rời phòng">
        <PhoneOff aria-hidden="true" />
      </DisconnectButton>
    </div>
  )
}

type DeviceProps = {
  source: Track.Source.Microphone | Track.Source.Camera
  kind: 'audioinput' | 'videoinput'
  label: string
  On: typeof Mic
  Off: typeof Mic
}

function DeviceControl({ source, kind, label, On, Off }: DeviceProps) {
  const { enabled, pending, toggle } = useTrackToggle({ source })
  const Icon = enabled ? On : Off
  return (
    <div className="device-control">
      <button
        type="button"
        className={enabled ? 'round' : 'round round-off'}
        onClick={() => void toggle()}
        disabled={pending}
        aria-pressed={enabled}
        aria-label={label}
        title={`${enabled ? 'Tắt' : 'Bật'} ${label.toLowerCase()}`}
      >
        <Icon aria-hidden="true" />
      </button>
      <MediaDeviceMenu kind={kind} aria-label={`Chọn ${label.toLowerCase()}`} />
    </div>
  )
}
