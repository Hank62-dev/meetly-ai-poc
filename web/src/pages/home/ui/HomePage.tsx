import { useLocation, useNavigate } from 'react-router'
import { RoomEntry } from '@/features/join-room'
import { MeetingList, ScheduleButton } from '@/features/schedule-meeting'
import { AppHeader } from '@/widgets/app-header'
import { CaptionDemo } from '@/widgets/home-demo'

export function HomePage() {
  const navigate = useNavigate()
  // Lý do bị đưa về đây, ví dụ cuộc họp đã kết thúc.
  const notice = (useLocation().state as { notice?: string } | null)?.notice

  return (
    <div className="page">
      <AppHeader />
      <main className="home">
        {notice && <p role="status" className="card home-notice">{notice}</p>}
        <h1>
          Mỗi người một thứ tiếng,<br />
          cùng một <em>meeting</em>
        </h1>
        <p className="lead">Phụ đề trực tiếp và bản dịch Việt – Anh. Ai cũng tự chọn ngôn ngữ mình muốn đọc.</p>
        <RoomEntry onEnter={(room) => navigate(`/room/${room}`)} extra={<ScheduleButton />} />
        <MeetingList />
        <CaptionDemo />
      </main>
    </div>
  )
}
