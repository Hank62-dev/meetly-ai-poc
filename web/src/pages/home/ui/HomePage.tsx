import { useNavigate } from 'react-router'
import { JoinRoomForm } from '@/features/join-room'

export function HomePage() {
  const navigate = useNavigate()

  return (
    <main className="join-page">
      <h1>Vào phòng họp</h1>
      <p>Gửi cùng một tên phòng cho mọi người để gặp nhau.</p>
      <JoinRoomForm
        onJoin={(name, connection) => navigate(`/room/${name}`, { state: connection })}
      />
      <p className="notice">Bản thử nghiệm. Đừng trao đổi thông tin nhạy cảm trong phòng.</p>
    </main>
  )
}
