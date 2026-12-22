import { LiveKitRoom, RoomAudioRenderer } from '@livekit/components-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { JoinRoomForm, type Connection } from '@/features/join-room'
import { AiPanel } from '@/widgets/ai-panel'
import { VideoStage } from '@/widgets/video-stage'

export function RoomPage() {
  const { room = '' } = useParams()
  const connection = useLocation().state as Connection | null
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  // Mở thẳng liên kết phòng: hỏi tên trước.
  if (!connection) {
    return (
      <main className="join-page">
        <h1>Vào phòng {room}</h1>
        <JoinRoomForm
          defaultRoom={room}
          onJoin={(name, next) => navigate(`/room/${name}`, { state: next, replace: true })}
        />
        <p className="notice">Bản thử nghiệm. Lời nói trong phòng được gửi tới dịch vụ nhận dạng giọng nói để làm phụ đề. Đừng trao đổi thông tin nhạy cảm trong phòng.</p>
      </main>
    )
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href)
    setCopied(true)
  }

  return (
    <LiveKitRoom
      className="room"
      data-lk-theme="default"
      serverUrl={connection.url}
      token={connection.token}
      audio
      video
      onDisconnected={() => navigate('/', { replace: true })}
      onError={(e) => setError(`Lỗi kết nối: ${e.message}`)}
      onMediaDeviceFailure={() => setError('Không dùng được mic hoặc camera. Kiểm tra quyền của trình duyệt.')}
    >
      <header className="room-header">
        <h1>{room}</h1>
        <button type="button" onClick={copyLink}>
          {copied ? 'Đã sao chép' : 'Sao chép liên kết'}
        </button>
      </header>
      {error && (
        <p role="alert" className="room-error">
          {error} <Link to="/">Về trang đầu</Link>
        </p>
      )}
      <div className="room-body">
        <div className="room-main">
          <VideoStage />
        </div>
        <AiPanel />
      </div>
      <RoomAudioRenderer />
    </LiveKitRoom>
  )
}
