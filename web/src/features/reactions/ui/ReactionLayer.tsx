import { useRoomContext } from '@livekit/components-react'
import { REACTION_TOPIC, REACTIONS, type Reaction } from '@poc/protocol'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Emoji } from '@/shared/ui/Emoji'
import { listeners } from '../model/local'

type Flying = { id: number; emoji: Reaction; name: string; left: number }

const SHOW_MS = 3500
const MIN_GAP_MS = 300
const COLORS = ['#34d399', '#fbbf24', '#f87171', '#60a5fa', '#e879f9']

/** Biểu tượng bay lên trên khung video; 🎉 kèm pháo giấy. */
export function ReactionLayer() {
  const room = useRoomContext()
  const [flying, setFlying] = useState<Flying[]>([])
  const nextId = useRef(0)

  const show = useCallback((emoji: Reaction, name: string) => {
    const id = ++nextId.current
    // Giới hạn số đang bay để ai bấm liên tục cũng không làm đơ trang.
    setFlying((current) => [...current.slice(-20), { id, emoji, name, left: 8 + Math.random() * 70 }])
    setTimeout(() => setFlying((current) => current.filter((f) => f.id !== id)), SHOW_MS)
  }, [])

  useEffect(() => {
    const mine = (emoji: Reaction) => show(emoji, 'Bạn')
    listeners.add(mine)
    const last = new Map<string, number>()
    room.registerTextStreamHandler(REACTION_TOPIC, async (reader, sender) => {
      const text = await reader.readAll()
      const emoji = REACTIONS.find((r) => r === text)
      if (!emoji || Date.now() - (last.get(sender.identity) ?? 0) < MIN_GAP_MS) return
      last.set(sender.identity, Date.now())
      show(emoji, room.remoteParticipants.get(sender.identity)?.name || 'Ai đó')
    })
    return () => {
      listeners.delete(mine)
      room.unregisterTextStreamHandler(REACTION_TOPIC)
    }
  }, [room, show])

  return (
    <div className="reactions" aria-live="polite">
      {flying.map((f) => (
        <p key={f.id} className="reaction" style={{ left: `${f.left}%` }}>
          <Emoji char={f.emoji} />
          <small>{f.name}</small>
        </p>
      ))}
      {flying.filter((f) => f.emoji === '🎉').slice(-2).map((f) => <Confetti key={f.id} seed={f.id} />)}
    </div>
  )
}

/** Vị trí suy từ số thứ tự, nên vẽ lại không làm mảnh giấy nhảy chỗ. */
function Confetti({ seed }: { seed: number }) {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 40 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37 + seed * 13) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${((i * 7) % 20) / 20}s` }} />
      ))}
    </div>
  )
}
