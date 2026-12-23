import { useEffect, useState } from 'react'
import { useShortcut } from '@/shared/lib/useShortcut'
import { ImagePlus, X } from '@/shared/ui/icons'
import type { CamStats } from '../lib/overlay'
import { GESTURE_INFO } from '../model/memes'
import { GESTURES, type Gesture } from '../model/rules'
import type { ReactionCam } from '../model/useReactionCam'

export function ReactionCamSettings({ cam }: { cam: ReactionCam }) {
  const [hud, setHud] = useState(false)

  return (
    <fieldset className="memes">
      <legend>Meme theo cử chỉ</legend>
      <label className="check">
        <input type="checkbox" checked={cam.enabled} onChange={(e) => cam.setEnabled(e.target.checked)} />
        Bật (cả phòng cùng thấy)
      </label>
      {cam.loading && <p className="muted" role="status">Đang tải bộ nhận diện…</p>}
      {GESTURES.map((gesture, i) => <Row key={gesture} cam={cam} gesture={gesture} shortcut={String(i + 1)} />)}
      {cam.enabled && (
        <>
          <Shortcuts cam={cam} />
          <p className="muted">Phím 1–6 bật thử từng meme, phím 0 tắt hết.</p>
          <label className="check">
            <input type="checkbox" checked={hud} onChange={(e) => setHud(e.target.checked)} />
            Xem chỉ số nhận diện
          </label>
          {hud && <Hud cam={cam} />}
        </>
      )}
    </fieldset>
  )
}

function Row({ cam, gesture, shortcut }: { cam: ReactionCam; gesture: Gesture; shortcut: string }) {
  const { label, hint, image } = GESTURE_INFO[gesture]
  return (
    <div className="meme-row">
      <label className="check" title={`${hint} (phím ${shortcut})`}>
        <input type="checkbox" checked={!cam.off.has(gesture)} onChange={() => cam.toggleGesture(gesture)} />
        <img src={cam.custom[gesture] ?? image} alt="" />
        <span><strong>{label}</strong><small>{hint}</small></span>
      </label>
      <label className="btn btn-ghost btn-icon" title="Đổi ảnh">
        <ImagePlus aria-hidden="true" />
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          aria-label={`Đổi ảnh: ${label}`}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void cam.setImage(gesture, file)
            e.target.value = ''
          }}
        />
      </label>
      {cam.custom[gesture] && (
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => void cam.setImage(gesture, null)} aria-label={`Dùng lại ảnh gốc: ${label}`}>
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

function Shortcuts({ cam }: { cam: ReactionCam }) {
  const fire = (i: number) => cam.overlay?.trigger(GESTURES[i]!)
  useShortcut('1', () => fire(0))
  useShortcut('2', () => fire(1))
  useShortcut('3', () => fire(2))
  useShortcut('4', () => fire(3))
  useShortcut('5', () => fire(4))
  useShortcut('6', () => fire(5))
  useShortcut('0', () => cam.setEnabled(false))
  return null
}

function Hud({ cam }: { cam: ReactionCam }) {
  const [stats, setStats] = useState<CamStats | null>(null)
  useEffect(() => {
    const timer = setInterval(() => setStats(cam.overlay?.stats() ?? null), 500)
    return () => clearInterval(timer)
  }, [cam.overlay])
  if (!stats) return null
  return (
    <p className="meme-hud">
      {stats.fps} FPS · nhận diện {Math.round(stats.detectMs)} ms · mặt {stats.face ? 'có' : 'không'} · tay {stats.hands} · há miệng {stats.jawOpen.toFixed(2)} · đang bật {stats.gesture ? GESTURE_INFO[stats.gesture].label : 'không'}
    </p>
  )
}
