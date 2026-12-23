import type { ReceivedChatMessage } from '@livekit/components-react'
import { MessageSquare, SendHorizontal } from '@/shared/ui/icons'
import { useEffect, useRef, useState, type FormEvent } from 'react'

const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })

type Props = {
  messages: ReceivedChatMessage[]
  send: (text: string) => Promise<unknown>
  draft: string
  onDraft: (draft: string) => void
}

export function ChatView({ messages, send, draft: text, onDraft: setText }: Props) {
  const [failed, setFailed] = useState(false)
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [messages])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const message = text.trim()
    if (!message) return
    setText('')
    setFailed(false)
    try {
      await send(message)
    } catch {
      setText(message)
      setFailed(true)
    }
  }

  return (
    <>
      {messages.length === 0 ? (
        <div className="panel-empty">
          <MessageSquare aria-hidden="true" />
          <p>Nhắn cho mọi người trong phòng. Người vào sau không thấy tin cũ.</p>
        </div>
      ) : (
        <ol ref={list} className="chat">
          {messages.map((message) => {
            const mine = message.from?.isLocal
            return (
              <li key={message.id} className={mine ? 'chat-mine' : undefined}>
                <p className="line-meta">
                  <strong>{mine ? 'Bạn' : message.from?.name || 'Ai đó'}</strong>
                  <time dateTime={new Date(message.timestamp).toISOString()}>{time.format(message.timestamp)}</time>
                </p>
                <p className="chat-bubble">{message.message}</p>
              </li>
            )
          })}
        </ol>
      )}
      {failed && <p className="panel-warning" role="alert">Chưa gửi được tin nhắn. Thử gửi lại.</p>}
      <form className="chat-form" onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Nhắn tin…" aria-label="Tin nhắn" maxLength={1000} />
        <button type="submit" className="btn btn-primary btn-icon" disabled={!text.trim()} aria-label="Gửi">
          <SendHorizontal aria-hidden="true" />
        </button>
      </form>
    </>
  )
}
