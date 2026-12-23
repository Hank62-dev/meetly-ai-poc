import { DisconnectButton } from '@livekit/components-react'
import { PhoneOff } from '@/shared/ui/icons'
import { useRef } from 'react'

/** `confirm`: trong phòng đang có nội dung sẽ mất khi rời đi thì hỏi lại. */
export function LeaveButton({ confirm }: { confirm: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const icon = <PhoneOff aria-hidden="true" />

  if (!confirm) {
    return <DisconnectButton className="round round-leave" aria-label="Rời phòng" title="Rời phòng">{icon}</DisconnectButton>
  }
  return (
    <>
      <button type="button" className="round round-leave" aria-label="Rời phòng" title="Rời phòng" onClick={() => dialog.current?.showModal()}>
        {icon}
      </button>
      <dialog ref={dialog} className="card leave-dialog" aria-labelledby="leave-title">
        <h2 id="leave-title">Rời phòng?</h2>
        <p>Phụ đề, tóm tắt và chat sẽ mất. Muốn giữ biên bản thì ở lại và bấm tải trước.</p>
        <div>
          <button type="button" className="btn btn-outline" autoFocus onClick={() => dialog.current?.close()}>Ở lại</button>
          <DisconnectButton className="btn btn-leave">Rời phòng</DisconnectButton>
        </div>
      </dialog>
    </>
  )
}
