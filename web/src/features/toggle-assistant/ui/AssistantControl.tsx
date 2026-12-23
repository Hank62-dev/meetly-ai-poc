import { Bot } from '@/shared/ui/icons'
import { useEffect, useState, type FormEvent } from 'react'
import { recall, remember } from '@/shared/lib/storage'
import { ActivationRequired, setAssistant } from '../api/setAssistant'

export type AssistantAccess = { room: string; hostKey: string; accessCode: string }

type Props = AssistantAccess & {
  present: boolean
  /** Chạy trước khi mời trợ lý ra, ví dụ để lấy bản tóm tắt cuối. */
  beforeRemove: () => Promise<unknown>
}

/** Chủ phòng mời trợ lý vào hoặc ra; người khác chỉ thấy trạng thái. */
export function AssistantControl({ room, hostKey, accessCode, present, beforeRemove }: Props) {
  const [waitingFor, setWaitingFor] = useState<boolean | null>(null)
  const [failed, setFailed] = useState(false)
  // null: chưa cần hỏi mã.
  const [code, setCode] = useState<string | null>(null)
  const [wrong, setWrong] = useState(false)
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
    setWrong(false)
    const activation = code ?? recall('assistantCode')
    setWaitingFor(on)
    try {
      // Không lấy được tóm tắt thì vẫn mời ra như chủ phòng muốn.
      if (!on) await beforeRemove().catch(() => {})
      await setAssistant(room, hostKey, accessCode, on, activation)
      if (on && activation) remember('assistantCode', activation)
      setCode(null)
    } catch (error) {
      setWaitingFor(null)
      if (error instanceof ActivationRequired) {
        setWrong(Boolean(activation))
        setCode('')
        remember('assistantCode', '')
      } else setFailed(true)
    }
  }

  function activate(event: FormEvent) {
    event.preventDefault()
    void set(true)
  }

  if (!hostKey) return present ? null : <p className="assistant assistant-note">Chủ phòng chưa bật trợ lý. Video và chat vẫn dùng được.</p>

  return (
    <div className="assistant">
      {present ? (
        <button type="button" className="btn btn-ghost assistant-remove" onClick={() => void set(false)} disabled={busy}>
          {busy ? 'Đang mời ra…' : 'Mời trợ lý ra khỏi phòng'}
        </button>
      ) : code !== null ? (
        <form className="activation" onSubmit={activate}>
          <input type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Mã kích hoạt trợ lý" aria-label="Mã kích hoạt trợ lý" required autoFocus autoComplete="off" />
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Đang vào…' : 'Kích hoạt'}</button>
          {wrong && <p role="alert" className="error">Mã không đúng.</p>}
        </form>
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
