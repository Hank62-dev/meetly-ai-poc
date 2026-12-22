import { API_URL } from '@/shared/config/api'

export async function createRoom(): Promise<{ room: string; hostKey: string }> {
  const response = await fetch(`${API_URL}/api/rooms`, { method: 'POST' }).catch(() => null)
  if (response?.ok) return response.json()
  throw new Error(response?.status === 429
    ? 'Bạn thử quá nhiều lần. Đợi một phút rồi tạo lại.'
    : 'Máy chủ chưa phản hồi. Đợi một phút rồi thử lại.')
}
