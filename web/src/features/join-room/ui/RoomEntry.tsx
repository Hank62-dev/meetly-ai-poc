import { ArrowRight, Video } from '@/shared/ui/icons'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { createRoom, keepHostKey, roomExists } from '@/entities/room'
import { wakeApi } from '../api/requestToken'
import { isRoomCode, roomFromInput } from '../model/connection'

export function RoomEntry({ onEnter, extra }: { onEnter: (room: string) => void; extra?: ReactNode }) {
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

  async function submit(event: FormEvent) {
    event.preventDefault()
    const room = roomFromInput(code)
    if (!isRoomCode(room)) setError('Mã phòng có dạng abc-defg-hij.')
    else if (await roomExists(room)) onEnter(room)
    else setError('Không có phòng này. Kiểm tra lại mã hoặc xin liên kết mới.')
  }

  return (
    <div className="entry">
      <div className="entry-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={() => void create()} disabled={creating}>
          <Video aria-hidden="true" />
          {creating ? 'Đang tạo phòng…' : 'Họp ngay'}
        </button>
        {extra}
        <form className="code-field" onSubmit={(e) => void submit(e)}>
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
