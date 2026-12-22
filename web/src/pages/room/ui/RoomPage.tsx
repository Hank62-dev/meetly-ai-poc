import { LiveKitRoom, RoomAudioRenderer, useParticipants } from '@livekit/components-react'
import { Users, X } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { InviteButton } from '@/features/invite'
import { hostKeyOf, isRoomCode, Lobby, type Session } from '@/features/join-room'
import { AiPanel } from '@/widgets/ai-panel'
import { AppHeader } from '@/widgets/app-header'
import { ControlBar, VideoStage } from '@/widgets/video-stage'

const DEVICE_ERROR = 'Không dùng được mic hoặc camera. Kiểm tra quyền của trình duyệt rồi bật lại.'

export function RoomPage() {
  const { room = '' } = useParams()
  if (!isRoomCode(room)) return <Navigate to="/" replace />
  return <Meeting key={room} room={room} />
}

function Meeting({ room }: { room: string }) {
  const [session, setSession] = useState<Session | null>(null)
  const [panelOpen, setPanelOpen] = useState(true)
  const [unread, setUnread] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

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

  return (
    <LiveKitRoom
      className="room"
      data-lk-theme="default"
      serverUrl={session.url}
      token={session.token}
      audio={session.audio}
      video={session.video}
      onDisconnected={() => navigate('/', { replace: true })}
      // Lỗi mic, camera là DOMException; còn lại là lỗi kết nối.
      onError={(e) => setError(e instanceof DOMException ? DEVICE_ERROR : `Lỗi kết nối: ${e.message}`)}
      onMediaDeviceFailure={() => setError(DEVICE_ERROR)}
    >
      <AppHeader>
        <PeopleCount />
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
          <VideoStage />
          <ControlBar panelOpen={panelOpen} unread={unread} onTogglePanel={() => setPanelOpen((open) => !open)} />
        </div>
        <AiPanel open={panelOpen} onClose={() => setPanelOpen(false)} onUnread={setUnread}
          access={{ room, hostKey: hostKeyOf(room), accessCode: session.accessCode }}
        />
      </div>
      <RoomAudioRenderer />
    </LiveKitRoom>
  )
}

function PeopleCount() {
  const count = useParticipants().filter((p) => !p.isAgent).length
  return (
    <span className="people" title="Số người trong phòng">
      <Users aria-hidden="true" />
      {count}
      <span className="sr-only"> người trong phòng</span>
    </span>
  )
}
