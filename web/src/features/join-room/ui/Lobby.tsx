import { createLocalVideoTrack, Room, type LocalVideoTrack } from 'livekit-client'
import { Mic, MicOff, Video, VideoOff } from '@/shared/ui/icons'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { titleOf } from '@/entities/meeting'
import { hostKeyOf } from '@/entities/room'
import { IS_DEPLOYED } from '@/shared/config/api'
import { recall, remember } from '@/shared/lib/storage'
import { Select } from '@/shared/ui/Select'
import { requestToken, wakeApi } from '../api/requestToken'
import { MAX_NAME_LENGTH, type Session } from '../model/connection'
import { MicLevel } from './MicLevel'

export function Lobby({ room, onJoin }: { room: string; onJoin: (session: Session) => void }) {
  const [name, setName] = useState(() => recall('name'))
  const [code, setCode] = useState(() => recall('code'))
  const [audio, setAudio] = useState(() => recall('mic') !== 'off')
  const [video, setVideo] = useState(() => recall('camera') !== 'off')
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(false)

  const [micId, setMicId] = useState(() => recall('micId'))
  const [cameraId, setCameraId] = useState(() => recall('cameraId'))
  const [mics, setMics] = useState<MediaDeviceInfo[]>([])
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])

  // Chỉ gọi sau khi đã mở được thiết bị: trước đó trình duyệt giấu tên.
  const listDevices = useCallback(() => {
    void Room.getLocalDevices('audioinput', false).then(setMics).catch(() => {})
    void Room.getLocalDevices('videoinput', false).then(setCameras).catch(() => {})
  }, [])

  useEffect(wakeApi, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setJoining(true)
    try {
      const connection = await requestToken(room, name, code, hostKeyOf(room))
      remember('name', name)
      remember('code', code)
      remember('mic', audio ? 'on' : 'off')
      remember('camera', video ? 'on' : 'off')
      remember('micId', micId)
      remember('cameraId', cameraId)
      onJoin({ ...connection, audio, video, micId, cameraId, accessCode: code })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không vào được phòng.')
      setJoining(false)
    }
  }

  return (
    <div className="lobby">
      <div>
        <Preview enabled={video} name={name} deviceId={cameraId} onReady={listDevices} />
        <div className="preview-toggles">
          <DeviceSwitch on={audio} onToggle={() => setAudio(!audio)} label="Mic" icon={audio ? Mic : MicOff} />
          <DeviceSwitch on={video} onToggle={() => setVideo(!video)} label="Camera" icon={video ? Video : VideoOff} />
        </div>
        {audio && <MicLevel deviceId={micId} onReady={listDevices} />}
        <div className="device-pickers">
          {audio && <DevicePicker label="Mic" devices={mics} value={micId} onChange={setMicId} />}
          {video && <DevicePicker label="Camera" devices={cameras} value={cameraId} onChange={setCameraId} />}
        </div>
      </div>
      <form className="card lobby-form" onSubmit={submit}>
        <h1>{titleOf(room) || 'Sẵn sàng vào họp?'}</h1>
        <p className="muted">
          Phòng <strong className="room-code">{room}</strong>
          {hostKeyOf(room) && '. Bạn là chủ phòng, trợ lý chỉ vào khi bạn mời.'}
        </p>
        <label>
          Tên của bạn
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={MAX_NAME_LENGTH} autoComplete="name" />
        </label>
        {IS_DEPLOYED && (
          <label>
            Mã truy cập
            <input type="password" value={code} onChange={(e) => setCode(e.target.value)} required />
          </label>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" className="btn btn-primary btn-lg" disabled={joining}>
          {joining ? 'Đang vào phòng…' : 'Vào phòng'}
        </button>
        <p className="notice">
          Khi bạn bật Phụ đề, lời bạn nói được gửi tới dịch vụ nhận dạng và dịch. Đây là bản thử nghiệm, đừng trao đổi thông tin nhạy cảm.
        </p>
      </form>
    </div>
  )
}

function DeviceSwitch({ on, onToggle, label, icon: Icon }: { on: boolean; onToggle: () => void; label: string; icon: typeof Mic }) {
  return (
    <button type="button" className={on ? 'btn btn-outline' : 'btn btn-off'} onClick={onToggle} aria-pressed={on}>
      <Icon aria-hidden="true" />
      {label}
    </button>
  )
}

function DevicePicker({ label, devices, value, onChange }: { label: string; devices: MediaDeviceInfo[]; value: string; onChange: (id: string) => void }) {
  // Chrome thêm hai mục "Default", "Communications" trỏ vào cùng thiết bị thật: gộp lại.
  const real = devices.filter((d) => d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications')
  if (!real.length) return null
  const options = [
    { value: '', label: `${label} mặc định` },
    // Bỏ mã phần cứng kiểu (04f2:b6dd) ở đuôi tên.
    ...real.map((d) => ({ value: d.deviceId, label: d.label.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '') || label })),
  ]
  return <Select label={`Chọn ${label.toLowerCase()}`} options={options} value={value} onChange={onChange} />
}

type PreviewProps = { enabled: boolean; name: string; deviceId: string; onReady: () => void }

function Preview({ enabled, name, deviceId, onReady }: PreviewProps) {
  const element = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let track: LocalVideoTrack | undefined
    let stopped = false
    createLocalVideoTrack(deviceId ? { deviceId } : {})
      .then((created) => {
        if (stopped) return created.stop()
        track = created
        setFailed(false)
        if (element.current) created.attach(element.current)
        onReady()
      })
      .catch(() => setFailed(true))
    return () => {
      stopped = true
      track?.stop()
    }
  }, [enabled, deviceId, onReady])

  return (
    <div className="preview">
      {enabled && !failed
        ? <video ref={element} muted playsInline aria-label="Hình từ camera của bạn" />
        : (
          <div className="preview-off">
            <span className="avatar avatar-lg" aria-hidden="true">{name.trim().charAt(0).toUpperCase() || '?'}</span>
            <p>{failed && enabled ? 'Không mở được camera. Kiểm tra quyền của trình duyệt.' : 'Camera đang tắt'}</p>
          </div>
        )}
    </div>
  )
}
