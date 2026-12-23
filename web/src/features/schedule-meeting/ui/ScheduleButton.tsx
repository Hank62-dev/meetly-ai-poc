import { CalendarClock } from '@/shared/ui/icons'
import { useRef, useState, type FormEvent } from 'react'
import { roomLink, saveMeeting, type Meeting } from '@/entities/meeting'
import { createRoom, keepHostKey } from '@/entities/room'
import { DateTimePicker } from '@/shared/ui/DateTimePicker'
import { CalendarActions } from './CalendarActions'

/** Tạo sẵn phòng để họp sau: có hoặc không đặt giờ. */
export function ScheduleButton() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [title, setTitle] = useState('')
  const [startsAt, setStartsAt] = useState<number | null>(null)
  const [timed, setTimed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<Meeting | null>(null)

  function open() {
    setTitle('')
    setStartsAt(null)
    setTimed(false)
    setError('')
    setCreated(null)
    dialog.current?.showModal()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { room, hostKey } = await createRoom()
      keepHostKey(room, hostKey)
      const meeting = { room, title: title.trim() || 'Cuộc họp Meetly', startsAt: timed ? startsAt : null }
      saveMeeting(meeting)
      setCreated(meeting)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa tạo được phòng.')
    }
    setBusy(false)
  }

  return (
    <>
      <button type="button" className="btn btn-outline btn-lg" onClick={open}>
        <CalendarClock aria-hidden="true" />
        Họp sau
      </button>
      <dialog ref={dialog} className="card schedule" aria-labelledby="schedule-title">
        <h2 id="schedule-title">{created ? 'Đã tạo cuộc họp' : 'Tạo cuộc họp dùng sau'}</h2>
        {created ? (
          <>
            <p><strong>{created.title}</strong></p>
            <input readOnly value={roomLink(created.room)} aria-label="Liên kết mời" onFocus={(e) => e.target.select()} />
            <CalendarActions meeting={created} />
          </>
        ) : (
          <form onSubmit={submit}>
            <label>
              Tên cuộc họp
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Họp nhóm thứ Hai" />
            </label>
            <label className="check">
              <input type="checkbox" checked={timed} onChange={(e) => { setTimed(e.target.checked); setStartsAt(null) }} />
              Hẹn ngày giờ
            </label>
            {timed && <DateTimePicker value={startsAt} onChange={setStartsAt} />}
            {error && <p role="alert" className="error">{error}</p>}
            <button type="submit" className="btn btn-primary" disabled={busy || (timed && startsAt === null)}>{busy ? 'Đang tạo…' : 'Tạo liên kết'}</button>
          </form>
        )}
        <button type="button" className="btn btn-ghost" onClick={() => dialog.current?.close()}>Đóng</button>
      </dialog>
    </>
  )
}
