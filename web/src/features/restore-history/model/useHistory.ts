import { useConnectionState, useRoomContext } from '@livekit/components-react'
import { HISTORY_RPC, HISTORY_TOPIC, historySchema, parseWith, type History } from '@poc/protocol'
import { ConnectionState } from 'livekit-client'
import { useEffect, useRef } from 'react'

/** Xin agent phần đã nói trước khi mình vào (hoặc trước khi tải lại trang). */
export function useHistory(agent: string | undefined, onHistory: (history: History) => void) {
  const room = useRoomContext()
  // Agent có thể hiện ra trước khi kết nối xong, lúc đó chưa gọi được.
  const connected = useConnectionState() === ConnectionState.Connected
  const receive = useRef(onHistory)
  useEffect(() => { receive.current = onHistory })

  useEffect(() => {
    if (!agent || !connected) return
    room.registerTextStreamHandler(HISTORY_TOPIC, async (reader, sender) => {
      if (!room.remoteParticipants.get(sender.identity)?.isAgent) return
      const history = parseWith(historySchema, await reader.readAll())
      if (history) receive.current(history)
    })
    let retry: ReturnType<typeof setTimeout> | undefined
    // Agent vừa vào có thể chưa kịp đăng ký: thử vài lần. Vẫn lỗi thì thôi, chỉ thiếu phần cũ.
    const ask = (left: number) =>
      void room.localParticipant
        .performRpc({ destinationIdentity: agent, method: HISTORY_RPC, payload: '' })
        .catch(() => { if (left > 0) retry = setTimeout(() => ask(left - 1), 2000) })
    ask(3)
    return () => {
      clearTimeout(retry)
      room.unregisterTextStreamHandler(HISTORY_TOPIC)
    }
  }, [room, agent, connected])
}
