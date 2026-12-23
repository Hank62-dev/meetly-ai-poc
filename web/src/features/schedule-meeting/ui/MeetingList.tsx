import { Trash2 } from '@/shared/ui/icons'
import { Link } from 'react-router'
import { removeMeeting, useMeetings } from '@/entities/meeting'
import { CalendarActions } from './CalendarActions'

const format = new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export function MeetingList() {
  const meetings = useMeetings()
  if (!meetings.length) return null

  return (
    <section className="meetings" aria-labelledby="meetings-title">
      <h2 id="meetings-title">Cuộc họp của bạn</h2>
      <ul>
        {meetings.map((meeting) => (
          <li key={meeting.room} className="card">
            <div>
              <strong>{meeting.title}</strong>
              <p className="muted">{meeting.startsAt ? format.format(meeting.startsAt) : 'Chưa hẹn giờ'} · <span className="room-code">{meeting.room}</span></p>
            </div>
            <Link className="btn btn-primary" to={`/room/${meeting.room}`}>Vào</Link>
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => removeMeeting(meeting.room)} aria-label={`Xóa ${meeting.title} khỏi danh sách`}>
              <Trash2 aria-hidden="true" />
            </button>
            <CalendarActions meeting={meeting} />
          </li>
        ))}
      </ul>
    </section>
  )
}
