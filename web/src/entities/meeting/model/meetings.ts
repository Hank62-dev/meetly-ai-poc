import { useMemo, useSyncExternalStore } from 'react'
import { recall, remember } from '@/shared/lib/storage'

/** Cuộc họp tạo sẵn, chỉ nhớ trên trình duyệt này. `startsAt` là epoch ms. */
export type Meeting = { room: string; title: string; startsAt: number | null }

const KEY = 'meetings'
const listeners = new Set<() => void>()

function parse(json: string): Meeting[] {
  try {
    const list: unknown = JSON.parse(json || '[]')
    return Array.isArray(list) ? list.filter((m): m is Meeting => typeof m?.room === 'string' && typeof m.title === 'string') : []
  } catch {
    return []
  }
}

function write(list: Meeting[]) {
  remember(KEY, JSON.stringify(list))
  listeners.forEach((notify) => notify())
}

export const saveMeeting = (meeting: Meeting) => write([...parse(recall(KEY)), meeting].slice(-20))
export const removeMeeting = (room: string) => write(parse(recall(KEY)).filter((m) => m.room !== room))
export const titleOf = (room: string) => parse(recall(KEY)).find((m) => m.room === room)?.title ?? ''

function subscribe(notify: () => void) {
  listeners.add(notify)
  window.addEventListener('storage', notify)
  return () => {
    listeners.delete(notify)
    window.removeEventListener('storage', notify)
  }
}

/** Sắp diễn ra trước; cuộc không đặt giờ nằm cuối. */
export function useMeetings(): Meeting[] {
  const json = useSyncExternalStore(subscribe, () => recall(KEY))
  return useMemo(() => parse(json).sort((a, b) => (a.startsAt ?? Infinity) - (b.startsAt ?? Infinity)), [json])
}
