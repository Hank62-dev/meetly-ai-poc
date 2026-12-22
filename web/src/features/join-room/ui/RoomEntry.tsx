import { ArrowRight, Video } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { wakeApi } from '../api/requestToken'
import { isRoomCode, newRoomCode, roomFromInput } from '../model/connection'

export function RoomEntry({ onEnter }: { onEnter: (room: string) => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  useEffect(wakeApi, [])

  function submit(event: FormEvent) {
    event.preventDefault()
    const room = roomFromInput(code)
    if (isRoomCode(room)) onEnter(room)
    else setError('Mã phòng gồm 3-40 ký tự: chữ không dấu, số và dấu gạch ngang.')
  }

  return (
    <div className="entry">
      <div className="entry-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={() => onEnter(newRoomCode())}>
          <Video aria-hidden="true" />
          Tạo phòng mới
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
