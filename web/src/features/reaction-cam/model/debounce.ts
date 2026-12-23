/** Chống nhấp nháy: đúng liên tục `onMs` mới bật, sai liên tục `offMs` mới tắt. */
export function createDebounce<T>(onMs = 200, offMs = 400) {
  let active: T | null = null
  let candidate: T | null = null
  let since = 0
  let lastSeen = 0
  return (seen: T | null, now: number): T | null => {
    if (seen !== null && seen === active) lastSeen = now
    if (seen !== candidate) {
      candidate = seen
      since = now
    }
    if (candidate !== null && candidate !== active && now - since >= onMs) {
      active = candidate
      lastSeen = now
    }
    if (active !== null && now - lastSeen >= offMs) active = null
    return active
  }
}
