import { useLocalParticipant, useParticipantAttribute, useRemoteParticipants } from '@livekit/components-react'
import { CAPTIONS_ATTRIBUTE } from '@poc/protocol'
import { Captions, CaptionsOff } from '@/shared/ui/icons'
import { useEffect, useState } from 'react'
import { useShortcut } from '@/shared/lib/useShortcut'

/** Bật thì lời của mình mới được trợ lý ghi thành phụ đề. Mỗi lần vào phòng đều bắt đầu ở trạng thái tắt. */
export function CaptioningButton() {
  const { localParticipant } = useLocalParticipant()
  const on = useParticipantAttribute(CAPTIONS_ATTRIBUTE, { participant: localParticipant }) === 'on'
  const [pending, setPending] = useState(false)
  const assistant = useRemoteParticipants().some((p) => p.isAgent)

  async function toggle() {
    if (pending || !assistant) return
    setPending(true)
    // Lỗi thì nút giữ nguyên trạng thái cũ, người dùng bấm lại được.
    await localParticipant.setAttributes({ [CAPTIONS_ATTRIBUTE]: on ? 'off' : 'on' }).catch(() => {})
    setPending(false)
  }
  useShortcut('c', () => void toggle())

  // Trợ lý rời phòng thì tắt luôn: mời lại không được tự ghi lời ai khi họ chưa bấm.
  useEffect(() => {
    if (!assistant && on) void localParticipant.setAttributes({ [CAPTIONS_ATTRIBUTE]: 'off' }).catch(() => {})
  }, [assistant, on, localParticipant])

  const Icon = on ? Captions : CaptionsOff
  return (
    <button
      type="button"
      className={on ? 'captioning captioning-on' : 'captioning'}
      onClick={() => void toggle()}
      disabled={pending || !assistant}
      aria-pressed={on}
      aria-label="Phụ đề cho lời tôi"
      aria-keyshortcuts="C"
      title={!assistant ? 'Chưa có trợ lý trong phòng' : on ? 'Trợ lý đang ghi lời bạn. Bấm để tắt (C)' : 'Bật để trợ lý ghi lời bạn thành phụ đề (C)'}
    >
      <Icon aria-hidden="true" />
      <span>Phụ đề</span>
    </button>
  )
}
