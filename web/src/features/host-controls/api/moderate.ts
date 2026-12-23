import { API_URL } from '@/shared/config/api'

export type HostAccess = { room: string; hostKey: string; accessCode: string }
export type HostAction = 'mute-mic' | 'stop-camera' | 'stop-screen' | 'lower-hand' | 'remove' | 'mute-all' | 'end'

/** API kiểm tra chìa khóa chủ phòng; web chỉ gửi yêu cầu. */
export async function moderate(access: HostAccess, action: HostAction, identity?: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/host`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...access, action, identity }),
  })
  if (!response.ok) throw new Error(`${response.status}`)
}
