import { CalendarPlus, Check, Copy, Download } from '@/shared/ui/icons'
import { useState } from 'react'
import { downloadIcs, googleCalendarUrl, roomLink, type Meeting } from '@/entities/meeting'

export function CalendarActions({ meeting }: { meeting: Meeting }) {
  const [copied, setCopied] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const { startsAt } = meeting

  async function copy() {
    try {
      await navigator.clipboard.writeText(roomLink(meeting.room))
      setCopied(true)
    } catch {
      setBlocked(true)
    }
  }

  return (
    <div className="calendar-actions">
      {blocked && <input readOnly value={roomLink(meeting.room)} aria-label="Liên kết mời để chép tay" onFocus={(e) => e.target.select()} autoFocus />}
      <button type="button" className="btn btn-outline" onClick={() => void copy()}>
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? 'Đã chép' : 'Chép liên kết'}
      </button>
      {startsAt !== null && (
        <>
          <a className="btn btn-outline" href={googleCalendarUrl({ ...meeting, startsAt })} target="_blank" rel="noreferrer">
            <CalendarPlus aria-hidden="true" />
            Google Calendar
          </a>
          <button type="button" className="btn btn-outline" onClick={() => downloadIcs({ ...meeting, startsAt })}>
            <Download aria-hidden="true" />
            File .ics
          </button>
        </>
      )}
    </div>
  )
}
