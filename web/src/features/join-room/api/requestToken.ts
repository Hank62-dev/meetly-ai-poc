import type { Connection } from '../model/connection'

type Problem = { errors?: Record<string, string[]> }

export async function requestToken(room: string, displayName: string): Promise<Connection> {
  const response = await fetch('/api/token', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ room, displayName }),
  }).catch(() => null)

  if (response?.ok) {
    const { token, url } = (await response.json()) as Connection
    return { token, url }
  }
  if (response?.status === 429) throw new Error('Bạn thử quá nhiều lần. Đợi một phút rồi vào lại.')
  if (response?.status === 400) {
    const problem = (await response.json()) as Problem
    throw new Error(Object.values(problem.errors ?? {}).flat().join(' '))
  }
  throw new Error('Không lấy được quyền vào phòng. Kiểm tra API đã chạy ở cổng 5080 chưa.')
}
