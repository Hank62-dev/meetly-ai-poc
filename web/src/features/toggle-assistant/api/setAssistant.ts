import { API_URL } from '@/shared/config/api'

export async function setAssistant(room: string, hostKey: string, accessCode: string, on: boolean): Promise<void> {
  const response = await fetch(`${API_URL}/api/agent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ room, hostKey, accessCode, on }),
  })
  if (!response.ok) throw new Error(`${response.status}`)
}
