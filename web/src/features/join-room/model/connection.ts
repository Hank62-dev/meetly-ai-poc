export type Connection = { token: string; url: string }

/** Kết nối kèm lựa chọn mic, camera ở màn chờ. */
export type Session = Connection & { audio: boolean; video: boolean }

export const ROOM_PATTERN = '[a-z0-9\\-]{3,40}'
export const MAX_NAME_LENGTH = 40

export const isRoomCode = (value: string) => new RegExp(`^${ROOM_PATTERN}$`).test(value)

/** Mã dạng abc-defg-hij: dễ đọc qua điện thoại, khó trùng. */
export function newRoomCode(): string {
  const letters = 'abcdefghijkmnpqrstuvwxyz'
  const random = crypto.getRandomValues(new Uint8Array(10))
  const code = Array.from(random, (n) => letters[n % letters.length]).join('')
  return `${code.slice(0, 3)}-${code.slice(3, 7)}-${code.slice(7)}`
}

/** Chấp nhận cả mã lẫn liên kết phòng được dán vào. */
export const roomFromInput = (value: string) =>
  value.trim().toLowerCase().replace(/\/+$/, '').split('/').pop() ?? ''
