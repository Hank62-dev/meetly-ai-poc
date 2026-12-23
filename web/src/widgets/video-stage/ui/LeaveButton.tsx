import { DisconnectButton } from '@livekit/components-react'
import { PhoneOff } from '@/shared/ui/icons'
import { useRef, useState } from 'react'

/**
 * `confirm`: trong phòng đang có nội dung sẽ mất khi rời đi thì hỏi lại.
 * `onEndForAll`: chủ phòng được chọn kết thúc cuộc họp.
 */
export function LeaveButton({ confirm, onEndForAll, pendingTasks }: { confirm: boolean; onEndForAll?: () => Promise<void>; pendingTasks: number }) {
  const [failed, setFailed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const icon = <PhoneOff aria-hidden="true" />

  if (!confirm && !onEndForAll) {
    return <DisconnectButton className="round round-leave" aria-label="Rời phòng" title="Rời phòng">{icon}</DisconnectButton>
  }
  return (
    <>
      <button type="button" className="round round-leave" aria-label="Rời phòng" title="Rời phòng" onClick={() => dialog.current?.showModal()}>
        {icon}
      </button>
      <dialog ref={dialog} className="card leave-dialog" aria-labelledby="leave-title">
        <h2 id="leave-title">Rời phòng?</h2>
        <p>{confirm ? 'Phụ đề, tóm tắt và chat sẽ mất. Muốn giữ biên bản thì ở lại và bấm tải trước.' : 'Bạn có thể vào lại bằng liên kết cũ.'}</p>
        {pendingTasks > 0 && <p className="pending-tasks">Bạn còn {pendingTasks} việc được giao chưa chốt. Ở lại và mở tab Tóm tắt để nhận hoặc từ chối.</p>}
        {failed && <p role="alert" className="error">Chưa kết thúc được. Thử lại sau một lát.</p>}
        <div>
          <button type="button" className="btn btn-outline" autoFocus onClick={() => dialog.current?.close()}>Ở lại</button>
          <DisconnectButton className="btn btn-leave">Rời phòng</DisconnectButton>
          {onEndForAll && (
            <button type="button" className="btn btn-leave end-all" onClick={() => { setFailed(false); void onEndForAll().catch(() => setFailed(true)) }}>
              Kết thúc cho mọi người
            </button>
          )}
        </div>
      </dialog>
    </>
  )
}
