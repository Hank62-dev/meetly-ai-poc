export type Connection = { token: string; url: string }

/** Kết nối kèm lựa chọn mic, camera ở màn chờ. */
export type Session = Connection & { audio: boolean; video: boolean; micId: string; cameraId: string; accessCode: string }

export const ROOM_PATTERN = '[a-z]{3}-[a-z]{4}-[a-z]{3}'
export const MAX_NAME_LENGTH = 40

export const isRoomCode = (value: string) => new RegExp(`^${ROOM_PATTERN}$`).test(value)

/** Chấp nhận cả mã lẫn liên kết phòng được dán vào. */
export const roomFromInput = (value: string) =>
  value.trim().toLowerCase().replace(/\/+$/, '').split('/').pop() ?? ''
