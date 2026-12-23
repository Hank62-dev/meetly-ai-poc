import { ChevronLeft, ChevronRight } from '@/shared/ui/icons'
import { useState } from 'react'

const monthName = new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric' })
const fullDate = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
/** Cách nhau 15 phút trong cả ngày. */
const SLOTS = Array.from({ length: 96 }, (_, i) => i * 15)

const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const at = (day: Date, minutes: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes)

/** Chọn ngày rồi chọn giờ. `value` là epoch ms, null là chưa chọn đủ. */
export function DateTimePicker({ value, onChange }: { value: number | null; onChange: (value: number | null) => void }) {
  const [now] = useState(() => new Date())
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
  const [day, setDay] = useState<Date | null>(null)
  const minutes = value === null ? null : new Date(value).getHours() * 60 + new Date(value).getMinutes()
  const today = startOfDay(now)

  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const blanks = (month.getDay() + 6) % 7 // tuần bắt đầu từ thứ Hai
  const shift = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1))

  function pickDay(next: Date) {
    setDay(next)
    // Giữ giờ đã chọn, trừ khi giờ đó đã qua trong ngày mới.
    onChange(minutes !== null && at(next, minutes) > now ? at(next, minutes).getTime() : null)
  }

  return (
    <div className="datetime">
      <div className="calendar-head">
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => shift(-1)} disabled={month <= today} aria-label="Tháng trước">
          <ChevronLeft aria-hidden="true" />
        </button>
        <strong aria-live="polite">{monthName.format(month)}</strong>
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => shift(1)} aria-label="Tháng sau">
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
      <div className="calendar-grid">
        {WEEKDAYS.map((name) => <span key={name} aria-hidden="true">{name}</span>)}
        {Array.from({ length: blanks }, (_, i) => <span key={`trống-${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = new Date(month.getFullYear(), month.getMonth(), i + 1)
          return (
            <button
              key={i}
              type="button"
              disabled={date < today}
              aria-pressed={day?.getTime() === date.getTime()}
              aria-current={date.getTime() === today.getTime() ? 'date' : undefined}
              aria-label={fullDate.format(date)}
              onClick={() => pickDay(date)}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      {day && (
        <>
          <p className="datetime-day">Giờ bắt đầu, {fullDate.format(day)}</p>
          <div
            className="time-grid"
            // Mở ra ở tầm giờ đang dùng được thay vì 00:00.
            ref={(grid) => {
              const target = grid?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? grid?.querySelector<HTMLElement>('[data-start]')
              // Chỉ cuộn trong lưới, không kéo cả hộp thoại.
              if (grid && target && !grid.scrollTop) grid.scrollTop = target.offsetTop
            }}
          >
            {SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                data-start={slot === (day.getTime() === today.getTime() ? Math.min(1425, Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 15) * 15) : 9 * 60) || undefined}
                disabled={at(day, slot) <= now}
                aria-pressed={minutes === slot}
                onClick={() => onChange(at(day, slot).getTime())}
              >
                {clock(slot)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
