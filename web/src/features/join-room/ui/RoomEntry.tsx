import { ArrowRight, Video } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { createRoom } from '../api/createRoom'
import { wakeApi } from '../api/requestToken'
import { isRoomCode, roomFromInput } from '../model/connection'
import { keepHostKey } from '../model/host'

export function RoomEntry({ onEnter }: { onEnter: (room: string) => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(wakeApi, [])

  async function create() {
    setError('')
    setCreating(true)
    try {
      const { room, hostKey } = await createRoom()
      keepHostKey(room, hostKey)
      onEnter(room)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa tạo được phòng.')
      setCreating(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const room = roomFromInput(code)
    if (isRoomCode(room)) onEnter(room)
    else setError('Mã phòng gồm 3-40 ký tự: chữ không dấu, số và dấu gạch ngang.')
  }

  return (
    <div className="entry">
      <div className="entry-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={() => void create()} disabled={creating}>
          <Video aria-hidden="true" />
          {creating ? 'Đang tạo phòng…' : 'Tạo phòng mới'}
        </button>
        <form className="code-field" onSubmit={submit}>
          <input
            value={code}
            onChange={(e) => { setCode(e.target.value); setError('') }}
            placeholder="Có mã hoặc liên kết?"
            aria-label="Mã phòng hoặc liên kết"
            autoCapitalize="none"
            autoCorrect="off"
            required
          />
          <button type="submit" className="btn btn-secondary btn-icon" aria-label="Vào phòng theo mã">
            <ArrowRight aria-hidden="true" />
          </button>
        </form>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  )
}
