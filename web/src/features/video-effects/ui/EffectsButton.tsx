import { useConnectionState, useLocalParticipant, useParticipantAttribute } from '@livekit/components-react'
import { FILTER_ATTRIBUTE } from '@poc/protocol'
import { ConnectionState } from 'livekit-client'
import { ImagePlus, WandSparkles, X } from '@/shared/ui/icons'
import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react'
import type { FrameOverlay } from '@/shared/lib/frameOverlay'
import { recall, remember } from '@/shared/lib/storage'
import { FILTERS } from '../model/filters'
import { useBackground } from '../model/useBackground'

const BACKGROUNDS = [
  { id: 'none', label: 'Không' },
  { id: 'blur-light', label: 'Mờ nhẹ' },
  { id: 'blur-strong', label: 'Mờ mạnh' },
  { id: '/backgrounds/phong-lam-viec.jpg', label: 'Phòng làm việc' },
  { id: '/backgrounds/hoang-hon.jpg', label: 'Hoàng hôn' },
  { id: '/backgrounds/meetly.jpg', label: 'Meetly' },
]

/** `children`: phần cài đặt của lớp phủ, do tầng trên ghép vào. */
export function EffectsButton({ overlay, onOverlayError, children }: { overlay: FrameOverlay | null; onOverlayError: () => void; children?: ReactNode }) {
  const { localParticipant } = useLocalParticipant()
  const { background, setBackground, status, cameraOn } = useBackground(overlay, onOverlayError)
  const filter = useParticipantAttribute(FILTER_ATTRIBUTE, { participant: localParticipant }) ?? ''
  const connected = useConnectionState() === ConnectionState.Connected
  const [custom, setCustom] = useState('')

  const pickFilter = (id: string) => {
    remember('filter', id)
    void localParticipant.setAttributes({ [FILTER_ATTRIBUTE]: id }).catch(() => {})
  }
  // Bộ lọc chọn lần trước được dùng lại, sau khi kết nối xong.
  useEffect(() => {
    if (connected && recall('filter')) void localParticipant.setAttributes({ [FILTER_ATTRIBUTE]: recall('filter') }).catch(() => {})
  }, [connected, localParticipant])

  useEffect(() => () => URL.revokeObjectURL(custom), [custom])

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setCustom(url)
    setBackground(url)
    event.target.value = ''
  }

  return (
    <>
      <button type="button" className={background !== 'none' || filter || overlay ? 'round round-active' : 'round'} popoverTarget="effects" aria-label="Nền và bộ lọc" title="Nền và bộ lọc">
        <WandSparkles aria-hidden="true" />
      </button>
      <div id="effects" popover="auto" className="card popover effects">
        <header>
          <h2>Nền và bộ lọc</h2>
          <button type="button" className="btn btn-ghost btn-icon" popoverTarget="effects" popoverTargetAction="hide" aria-label="Đóng">
            <X aria-hidden="true" />
          </button>
        </header>
        {!cameraOn && <p className="panel-warning">Bật camera để thấy hiệu ứng.</p>}
        <fieldset>
          <legend>Phía sau bạn</legend>
          <div className="choices">
            {BACKGROUNDS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className="choice"
                aria-pressed={background === id}
                style={id.startsWith('/') ? { backgroundImage: `url(${id})` } : undefined}
                data-image={id.startsWith('/') || undefined}
                onClick={() => setBackground(id)}
              >
                {label}
              </button>
            ))}
            <label className="choice" data-pressed={background === custom && custom !== ''}>
              <ImagePlus aria-hidden="true" />
              Ảnh của bạn
              <input type="file" accept="image/*" className="sr-only" onChange={upload} />
            </label>
          </div>
        </fieldset>
        <p className="muted" role="status">
          {status === 'loading' ? 'Đang tải bộ xử lý nền…' : status === 'failed' ? 'Trình duyệt này chưa đổi được nền.' : ''}
        </p>
        <fieldset>
          <legend>Bộ lọc màu</legend>
          <div className="choices">
            {FILTERS.map(({ id, label }) => (
              <button key={id} type="button" className="choice" aria-pressed={filter === id} onClick={() => pickFilter(id)}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        {children}
      </div>
    </>
  )
}
