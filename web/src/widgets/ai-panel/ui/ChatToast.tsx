import type { ReceivedChatMessage } from '@livekit/components-react'
import { useEffect } from 'react'
import { MessageSquare } from '@/shared/ui/icons'
import { toast } from '@/shared/lib/toast'

const SHOW_MS = 6000

type Props = { message: ReceivedChatMessage; onOpen: () => void; onDismiss: () => void }

/** Báo tin nhắn mới khi người dùng không nhìn thấy đoạn chat; bấm "Mở" thì vào chat. */
export function ChatToast({ message, onOpen, onDismiss }: Props) {
  useEffect(() => {
    let id: string | number | undefined
    // Hoãn một nhịp để lần chạy thử của StrictMode không tạo rồi hủy toast.
    const timer = setTimeout(() => {
      id = toast(message.from?.name || 'Ai đó', {
        id: `chat-${message.id}`,
        description: message.message,
        icon: <MessageSquare aria-hidden="true" />,
        duration: SHOW_MS,
        action: { label: 'Mở', onClick: onOpen },
        onDismiss,
        onAutoClose: onDismiss,
      })
    })
    return () => {
      clearTimeout(timer)
      if (id !== undefined) toast.dismiss(id)
    }
    // Mỗi tin nhắn một toast; hai hàm kia đổi theo từng lần vẽ nên không tính vào.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message.id])

  return null
}
