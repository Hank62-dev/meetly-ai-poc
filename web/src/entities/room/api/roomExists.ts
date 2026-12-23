import { API_URL } from '@/shared/config/api'

/** Chỉ trả về false khi server nói rõ là không có; mạng lỗi thì để bước vào phòng tự báo. */
export async function roomExists(room: string): Promise<boolean> {
  const response = await fetch(`${API_URL}/api/rooms/${encodeURIComponent(room)}`).catch(() => null)
  const body = response?.ok ? ((await response.json().catch(() => null)) as { exists?: boolean } | null) : null
  return body?.exists !== false
}
