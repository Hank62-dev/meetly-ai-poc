import { useState } from 'react'
import { MicOff } from '@/shared/ui/icons'
import { moderate, type HostAccess } from '../api/moderate'

export function MuteAllButton({ access }: { access: HostAccess }) {
  const [failed, setFailed] = useState(false)
  return (
    <>
      <button
        type="button"
        className="btn btn-outline mute-all"
        onClick={() => { setFailed(false); void moderate(access, 'mute-all').catch(() => setFailed(true)) }}
      >
        <MicOff aria-hidden="true" />
        Tắt mic mọi người
      </button>
      {failed && <p role="alert" className="error">Chưa làm được. Đợi một lát rồi thử lại.</p>}
    </>
  )
}
