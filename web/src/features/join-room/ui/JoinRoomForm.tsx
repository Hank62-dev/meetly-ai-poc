import { useEffect, useState, type FormEvent } from 'react'
import { IS_DEPLOYED } from '@/shared/config/api'
import { requestToken, wakeApi } from '../api/requestToken'
import { MAX_NAME_LENGTH, ROOM_PATTERN, type Connection } from '../model/connection'

type Props = {
  defaultRoom?: string
  onJoin: (room: string, connection: Connection) => void
}

export function JoinRoomForm({ defaultRoom = '', onJoin }: Props) {
  const [room, setRoom] = useState(defaultRoom)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [joining, setJoining] = useState(false)

  useEffect(wakeApi, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setJoining(true)
    try {
      onJoin(room, await requestToken(room, name, code))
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
      {IS_DEPLOYED && (
        <label>
          Mã truy cập
          <input type="password" value={code} onChange={(e) => setCode(e.target.value)} required />
        </label>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" disabled={joining}>
        {joining ? 'Đang vào phòng…' : 'Vào phòng'}
      </button>
    </form>
  )
}
