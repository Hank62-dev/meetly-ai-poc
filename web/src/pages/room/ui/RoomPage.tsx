import { LiveKitRoom, RoomAudioRenderer, useRoomContext } from '@livekit/components-react'
import { X } from '@/shared/ui/icons'
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { DisconnectReason, VideoPresets } from 'livekit-client'
import { RaisedHands } from '@/features/raise-hand'
import { hostKeyOf, roomExists } from '@/entities/room'
import { LayoutButton, useLayoutPrefs } from '@/features/change-layout'
import { PeopleButton } from '@/features/list-participants'
import { moderate, MuteAllButton, PersonActions } from '@/features/host-controls'
import { InviteButton } from '@/features/invite'
import { isRoomCode, Lobby, type Session } from '@/features/join-room'
import { AiPanel } from '@/widgets/ai-panel'
import { AppHeader } from '@/widgets/app-header'
import { ControlBar, VideoStage } from '@/widgets/video-stage'

const DEVICE_ERROR = 'Không dùng được mic hoặc camera. Kiểm tra quyền của trình duyệt rồi bật lại.'

const NO_ROOM = 'Không có phòng này. Kiểm tra lại mã hoặc xin liên kết mới.'

export function RoomPage() {
  const { room = '' } = useParams()
  const code = room.toLowerCase()
  if (!isRoomCode(code)) return <Navigate to="/" replace state={{ notice: NO_ROOM }} />
  if (code !== room) return <Navigate to={`/room/${code}`} replace />
  return <Meeting key={room} room={room} />
}

function Meeting({ room }: { room: string }) {
  const [session, setSession] = useState<Session | null>(null)
  // Màn hẹp thì ưu tiên video, khung bên mở khi cần.
  const [panelOpen, setPanelOpen] = useState(() => !window.matchMedia('(max-width: 860px)').matches)
  const [unread, setUnread] = useState(false)
  const [error, setError] = useState('')
  const [hasContent, setHasContent] = useState(false)
  const navigate = useNavigate()
  const [layout, setLayout] = useLayoutPrefs()

  useEffect(() => {
    let left = false
    void roomExists(room).then((exists) => {
      if (!exists && !left) navigate('/', { replace: true, state: { notice: NO_ROOM } })
    })
    return () => { left = true }
  }, [room, navigate])
  // Mic, camera đã chọn ở màn chờ, dùng cả khi bật lại giữa buổi.
  const options = useMemo(
    () => ({
      // Mặc định SDK ngắt ngay ở beforeunload: bấm "Hủy" ở hộp hỏi vẫn bị đá khỏi phòng.
      disconnectOnPageLeave: false,
      audioCaptureDefaults: { deviceId: session?.micId || undefined },
      videoCaptureDefaults: { deviceId: session?.cameraId || undefined, resolution: VideoPresets.h720.resolution },
      publishDefaults: {
        videoEncoding: { maxBitrate: 2_500_000, maxFramerate: 30 },
        // Người xem mạng yếu nhận lớp nhỏ hơn; 360p là mức thấp nhất còn nhìn rõ mặt.
        videoSimulcastLayers: [VideoPresets.h360],
        // Máy hay mạng đuối thì giảm khung hình chứ không làm mờ ảnh.
        degradationPreference: 'maintain-resolution' as const,
      },
    }),
    [session],
  )

  if (!session) {
    return (
      <div className="page">
        <AppHeader />
        <main>
          <Lobby room={room} onJoin={setSession} />
        </main>
      </div>
    )
  }

  const host = hostKeyOf(room) ? { room, hostKey: hostKeyOf(room), accessCode: session.accessCode } : null

  return (
    <LiveKitRoom
      className="room"
      data-lk-theme="default"
      serverUrl={session.url}
      token={session.token}
      options={options}
      audio={session.audio}
      video={session.video}
      onDisconnected={(reason) => {
        const notice =
          reason === DisconnectReason.PARTICIPANT_REMOVED ? 'Chủ phòng đã mời bạn ra khỏi phòng.'
          : reason === DisconnectReason.ROOM_DELETED ? 'Cuộc họp đã kết thúc.'
          : undefined
        navigate('/', { replace: true, state: { notice } })
      }}
      // Lỗi mic, camera là DOMException; còn lại là lỗi kết nối.
      onError={(e) => setError(e instanceof DOMException ? DEVICE_ERROR : `Lỗi kết nối: ${e.message}`)}
      // Chia sẻ màn hình bị từ chối thì không có kind, không phải lỗi mic hay camera.
      onMediaDeviceFailure={(_, kind) => kind && setError(DEVICE_ERROR)}
    >
      <AppHeader>
        <RaisedHands />
        <PeopleButton
          personActions={host ? (person) => <PersonActions access={host} person={person} /> : undefined}
          footer={host && <MuteAllButton access={host} />}
        />
        <LayoutButton prefs={layout} onChange={setLayout} />
        <InviteButton room={room} />
      </AppHeader>
      {error && (
        <p role="alert" className="room-error">
          <span>{error}</span>
          <Link to="/">Về trang đầu</Link>
          <button type="button" onClick={() => setError('')} aria-label="Đóng thông báo">
            <X aria-hidden="true" />
          </button>
        </p>
      )}
      <div className="room-body">
        <div className="room-main">
          <VideoStage prefs={layout} />
          <ControlBar panelOpen={panelOpen} unread={unread} confirmLeave={hasContent} onEndForAll={host ? () => moderate(host, 'end') : undefined} onTogglePanel={() => setPanelOpen((open) => !open)} />
        </div>
        <AiPanel open={panelOpen} onClose={() => setPanelOpen(false)} onOpen={() => setPanelOpen(true)} onUnread={setUnread} onContent={setHasContent}
          access={{ room, hostKey: hostKeyOf(room), accessCode: session.accessCode }}
        />
      </div>
      <RoomAudioRenderer />
      <LeaveOnPageHide />
    </LiveKitRoom>
  )
}

/** Đóng hay tải lại trang thật thì rời phòng ngay, không để lại người "ma". */
function LeaveOnPageHide() {
  const room = useRoomContext()
  useEffect(() => {
    const leave = () => void room.disconnect()
    window.addEventListener('pagehide', leave)
    return () => window.removeEventListener('pagehide', leave)
  }, [room])
  return null
}
