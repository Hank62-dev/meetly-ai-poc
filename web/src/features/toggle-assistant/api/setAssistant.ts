import { API_URL } from '@/shared/config/api'

/** Máy chủ đòi mã kích hoạt (hoặc mã vừa gửi không đúng). */
export class ActivationRequired extends Error {}

export async function setAssistant(room: string, hostKey: string, accessCode: string, on: boolean, assistantCode = ''): Promise<void> {
  const response = await fetch(`${API_URL}/api/agent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ room, hostKey, accessCode, on, assistantCode }),
  })
  if (response.status === 428) throw new ActivationRequired()
  if (!response.ok) throw new Error(`${response.status}`)
}
