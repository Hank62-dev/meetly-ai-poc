import { API_URL, IS_DEPLOYED } from '@/shared/config/api'
import type { Connection } from '../model/connection'

type Problem = { errors?: Record<string, string[]> }

export async function requestToken(room: string, displayName: string, accessCode: string, hostKey: string): Promise<Connection> {
  const response = await fetch(`${API_URL}/api/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ room, displayName, accessCode, hostKey }),
  }).catch(() => null)

  if (response?.ok) {
    const { token, url } = (await response.json()) as Connection
    return { token, url }
  }
  if (response?.status === 401) throw new Error('Mã truy cập không đúng.')
  if (response?.status === 429) throw new Error('Bạn thử quá nhiều lần. Đợi một phút rồi vào lại.')
  if (response?.status === 400) {
    const problem = (await response.json()) as Problem
    throw new Error(Object.values(problem.errors ?? {}).flat().join(' '))
  }
  throw new Error(
    IS_DEPLOYED
      ? 'Máy chủ chưa phản hồi. Đợi một phút rồi thử lại.'
      : 'Không lấy được quyền vào phòng. Kiểm tra API đã chạy ở cổng 5080 chưa.',
  )
}

/** Đánh thức API đang ngủ ngay khi mở trang, để lúc bấm vào phòng đỡ phải chờ. */
export function wakeApi(): void {
  if (IS_DEPLOYED) void fetch(`${API_URL}/healthz`).catch(() => {})
}
