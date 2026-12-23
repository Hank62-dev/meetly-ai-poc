import type { ReceivedChatMessage } from '@livekit/components-react'
import { MessageSquare, X } from '@/shared/ui/icons'
import { useEffect } from 'react'

const SHOW_MS = 6000

type Props = { message: ReceivedChatMessage; onOpen: () => void; onDismiss: () => void }

/** Báo tin nhắn mới khi người dùng không nhìn thấy đoạn chat; bấm vào thì mở chat. */
export function ChatToast({ message, onOpen, onDismiss }: Props) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, SHOW_MS)
    return () => clearTimeout(timer)
    // Mỗi tin nhắn đếm giờ riêng; hàm đóng đổi theo từng lần vẽ nên không tính vào.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message.id])

  return (
    <div className="card chat-toast" role="status">
      <button type="button" className="chat-toast-open" onClick={onOpen}>
        <MessageSquare aria-hidden="true" />
        <span>
          <strong>{message.from?.name || 'Ai đó'}</strong>
          <span>{message.message}</span>
        </span>
      </button>
      <button type="button" className="btn btn-ghost btn-icon" onClick={onDismiss} aria-label="Đóng thông báo tin nhắn">
        <X aria-hidden="true" />
      </button>
    </div>
  )
}
