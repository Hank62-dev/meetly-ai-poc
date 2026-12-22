import type { Meeting } from '../model/meetings'

const HOUR = 3_600_000

export const roomLink = (room: string) => `${window.location.origin}/room/${room}`

/** Dạng 20261223T090000Z mà cả Google Calendar lẫn file .ics dùng. */
const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d{3}/g, '')

export function googleCalendarUrl({ room, title, startsAt }: Meeting & { startsAt: number }) {
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${stamp(startsAt)}/${stamp(startsAt + HOUR)}`,
    details: `Vào họp: ${roomLink(room)}`,
  })
  return `https://calendar.google.com/calendar/render?${query}`
}

export function downloadIcs({ room, title, startsAt }: Meeting & { startsAt: number }) {
  const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meetly//PoC//VI',
    'BEGIN:VEVENT', `UID:${room}@meetly`, `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(startsAt)}`, `DTEND:${stamp(startsAt + HOUR)}`,
    `SUMMARY:${escape(title)}`, `DESCRIPTION:${escape(`Vào họp: ${roomLink(room)}`)}`, `URL:${roomLink(room)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `meetly-${room}.ics`
  link.click()
  URL.revokeObjectURL(url)
}
