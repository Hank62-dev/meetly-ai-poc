import { useIsMuted } from '@livekit/components-react'
import { HAND_ATTRIBUTE } from '@poc/protocol'
import { Track, type Participant } from 'livekit-client'
import { useState } from 'react'
import { MicOff, ScreenShareOff, UserMinus, VideoOff, Hand } from '@/shared/ui/icons'
import { moderate, type HostAccess, type HostAction } from '../api/moderate'

/** Nút quản lý một người, chỉ chủ phòng thấy. */
export function PersonActions({ access, person }: { access: HostAccess; person: Participant }) {
  const muted = useIsMuted({ participant: person, source: Track.Source.Microphone })
  const cameraOff = useIsMuted({ participant: person, source: Track.Source.Camera })
  const sharing = person.getTrackPublication(Track.Source.ScreenShare) !== undefined
  const hand = Boolean(person.attributes[HAND_ATTRIBUTE])
  const [confirming, setConfirming] = useState(false)
  const [failed, setFailed] = useState(false)
  const name = person.name || person.identity

  async function run(action: HostAction) {
    setFailed(false)
    setConfirming(false)
    await moderate(access, action, person.identity).catch(() => setFailed(true))
  }

  return (
    <div className="person-actions" role="group" aria-label={`Quản lý ${name}`}>
      {!muted && <button type="button" onClick={() => void run('mute-mic')}><MicOff aria-hidden="true" />Tắt mic</button>}
      {!cameraOff && <button type="button" onClick={() => void run('stop-camera')}><VideoOff aria-hidden="true" />Tắt camera</button>}
      {sharing && <button type="button" onClick={() => void run('stop-screen')}><ScreenShareOff aria-hidden="true" />Dừng chia sẻ</button>}
      {hand && <button type="button" onClick={() => void run('lower-hand')}><Hand aria-hidden="true" />Hạ tay</button>}
      <button type="button" className="danger" onClick={() => (confirming ? void run('remove') : setConfirming(true))} onBlur={() => setConfirming(false)}>
        <UserMinus aria-hidden="true" />
        {confirming ? 'Bấm lần nữa để mời ra' : 'Mời ra'}
      </button>
      {failed && <span role="alert" className="error">Chưa làm được.</span>}
    </div>
  )
}
