import { MediaDeviceMenu, StartAudio, useTrackToggle } from '@livekit/components-react'
import { Track } from 'livekit-client'
import { Mic, MicOff, More, PanelRight, Video, VideoOff } from '@/shared/ui/icons'
import { RaiseHandButton } from '@/features/raise-hand'
import { ReactionButton } from '@/features/reactions'
import { ShareScreenButton } from '@/features/share-screen'
import { CaptioningButton } from '@/features/toggle-captioning'
import { EffectsButton } from '@/features/video-effects'
import { useState } from 'react'
import { ReactionCamSettings, useReactionCam } from '@/features/reaction-cam'
import { useShortcut } from '@/shared/lib/useShortcut'
import { LeaveButton } from './LeaveButton'

type Props = { panelOpen: boolean; unread: boolean; onTogglePanel: () => void; confirmLeave: boolean; onEndForAll?: () => Promise<void>; pendingTasks: number }

export function ControlBar({ panelOpen, unread, onTogglePanel, confirmLeave, onEndForAll, pendingTasks }: Props) {
  useShortcut('b', onTogglePanel)
  const [more, setMore] = useState(false)
  const cam = useReactionCam()

  return (
    <div className="control-bar">
      {/* Trình duyệt chặn tự phát tiếng thì nút này hiện ra. */}
      <StartAudio label="Bật tiếng" className="btn btn-primary" />
      <DeviceControl source={Track.Source.Microphone} kind="audioinput" label="Mic" shortcut="m" On={Mic} Off={MicOff} />
      <DeviceControl source={Track.Source.Camera} kind="videoinput" label="Camera" shortcut="v" On={Video} Off={VideoOff} />
      <CaptioningButton />
      {/* Màn hình rộng thì các nút này nằm thẳng trên thanh; điện thoại thì nằm trong khay. */}
      <div className="more-tray" data-open={more}>
        <ShareScreenButton />
        <ReactionButton />
        <RaiseHandButton />
        <EffectsButton overlay={cam.overlay} onOverlayError={cam.fail}>
          <ReactionCamSettings cam={cam} />
        </EffectsButton>
      </div>
      <button type="button" className={more ? 'round round-active more-toggle' : 'round more-toggle'} onClick={() => setMore(!more)} aria-expanded={more} aria-label="Thêm">
        <More aria-hidden="true" />
      </button>
      <button
        type="button"
        className={panelOpen ? 'round round-active' : 'round'}
        onClick={onTogglePanel}
        aria-pressed={panelOpen}
        aria-label={unread ? 'Bảng bên, có tin nhắn mới' : 'Bảng bên'}
        aria-keyshortcuts="B"
        title={`${panelOpen ? 'Ẩn' : 'Hiện'} phụ đề, tóm tắt, chat (B)`}
      >
        <PanelRight aria-hidden="true" />
        {unread && <i className="unread" aria-hidden="true" />}
      </button>
      <LeaveButton confirm={confirmLeave} onEndForAll={onEndForAll} pendingTasks={pendingTasks} />
    </div>
  )
}

type DeviceProps = {
  source: Track.Source.Microphone | Track.Source.Camera
  kind: 'audioinput' | 'videoinput'
  label: string
  shortcut: string
  On: typeof Mic
  Off: typeof Mic
}

function DeviceControl({ source, kind, label, shortcut, On, Off }: DeviceProps) {
  const { enabled, pending, toggle } = useTrackToggle({ source })
  const Icon = enabled ? On : Off
  useShortcut(shortcut, () => { if (!pending) void toggle() })
  return (
    <div className="device-control">
      <button
        type="button"
        className={enabled ? 'round' : 'round round-off'}
        onClick={() => void toggle()}
        disabled={pending}
        aria-pressed={enabled}
        aria-label={label}
        title={`${enabled ? 'Tắt' : 'Bật'} ${label.toLowerCase()} (${shortcut.toUpperCase()})`}
        aria-keyshortcuts={shortcut.toUpperCase()}
      >
        <Icon aria-hidden="true" />
      </button>
      <MediaDeviceMenu kind={kind} aria-label={`Chọn ${label.toLowerCase()}`} />
    </div>
  )
}
