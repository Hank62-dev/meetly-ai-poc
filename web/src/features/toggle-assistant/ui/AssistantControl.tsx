import { Bot } from '@/shared/ui/icons'
import { useEffect, useState } from 'react'
import { setAssistant } from '../api/setAssistant'

export type AssistantAccess = { room: string; hostKey: string; accessCode: string }

type Props = AssistantAccess & {
  present: boolean
  /** Chạy trước khi mời trợ lý ra, ví dụ để lấy bản tóm tắt cuối. */
  beforeRemove: () => Promise<unknown>
}

/** Chủ tọa mời trợ lý vào hoặc ra; người khác chỉ thấy trạng thái. */
export function AssistantControl({ room, hostKey, accessCode, present, beforeRemove }: Props) {
  const [waitingFor, setWaitingFor] = useState<boolean | null>(null)
  const [failed, setFailed] = useState(false)
  const busy = waitingFor !== null && waitingFor !== present

  // Đã tới trạng thái mong muốn thì thôi chờ, để agent tự rời sau đó không làm nút kẹt ở "đang vào".
  if (waitingFor === present) setWaitingFor(null)

  // Agent có thể không vào được; quá lâu thì cho bấm lại.
  useEffect(() => {
    if (!busy) return
    const timer = setTimeout(() => { setWaitingFor(null); setFailed(true) }, 45_000)
    return () => clearTimeout(timer)
  }, [busy])

  async function set(on: boolean) {
    setFailed(false)
    setWaitingFor(on)
    try {
      // Không lấy được tóm tắt thì vẫn mời ra như chủ tọa muốn.
      if (!on) await beforeRemove().catch(() => {})
      await setAssistant(room, hostKey, accessCode, on)
    } catch {
      setWaitingFor(null)
      setFailed(true)
    }
  }

  if (!hostKey) return present ? null : <p className="assistant assistant-note">Chủ tọa chưa bật trợ lý. Video và chat vẫn dùng được.</p>

  return (
    <div className="assistant">
      {present ? (
        <button type="button" className="btn btn-ghost assistant-remove" onClick={() => void set(false)} disabled={busy}>
          {busy ? 'Đang mời ra…' : 'Mời trợ lý ra khỏi phòng'}
        </button>
      ) : (
        <button type="button" className="btn btn-primary" onClick={() => void set(true)} disabled={busy}>
          <Bot aria-hidden="true" />
          {busy ? 'Trợ lý đang vào…' : 'Mời trợ lý vào phòng'}
        </button>
      )}
      {failed && <p role="alert" className="error">Chưa làm được. Đợi một lát rồi bấm lại.</p>}
    </div>
  )
}
