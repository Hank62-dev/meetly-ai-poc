import { useState, type FormEvent } from 'react'
import { requestToken } from '../api/requestToken'
import { MAX_NAME_LENGTH, ROOM_PATTERN, type Connection } from '../model/connection'

type Props = {
  defaultRoom?: string
  onJoin: (room: string, connection: Connection) => void
}

export function JoinRoomForm({ defaultRoom = '', onJoin }: Props) {
  const [room, setRoom] = useState(defaultRoom)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setJoining(true)
    try {
      onJoin(room, await requestToken(room, name))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không vào được phòng.')
    } finally {
      setJoining(false)
    }
  }

  return (
    <form className="join-form" onSubmit={submit}>
      <label>
        Tên phòng
        <input
          value={room}
          onChange={(e) => setRoom(e.target.value.toLowerCase())}
          required
          pattern={ROOM_PATTERN}
          title="3-40 ký tự: chữ thường không dấu, số, dấu gạch ngang"
          placeholder="hop-nhom"
          autoCapitalize="none"
          autoCorrect="off"
        />
      </label>
      <label>
        Tên của bạn
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={MAX_NAME_LENGTH}
          autoComplete="name"
        />
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" disabled={joining}>
        {joining ? 'Đang vào phòng…' : 'Vào phòng'}
      </button>
    </form>
  )
}
