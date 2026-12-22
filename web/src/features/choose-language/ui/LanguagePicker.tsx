import { useConnectionState, useRoomContext } from '@livekit/components-react'
import { TRANSLATE_ATTRIBUTE, type TargetLanguage } from '@poc/protocol'
import { ConnectionState } from 'livekit-client'

export type LanguageChoice = TargetLanguage | 'off'

type Props = { value: LanguageChoice; onChange: (value: LanguageChoice) => void; onError: () => void }

export function LanguagePicker({ value, onChange, onError }: Props) {
  const room = useRoomContext()
  // Đặt attribute trước khi kết nối xong thì SDK bỏ qua mà không báo lỗi.
  const connected = useConnectionState() === ConnectionState.Connected

  async function choose(next: LanguageChoice) {
    onChange(next)
    try {
      await room.localParticipant.setAttributes({ [TRANSLATE_ATTRIBUTE]: next })
    } catch {
      onChange(value)
      onError()
    }
  }

  return (
    <label className="language-picker">
      Dịch sang
      <select value={value} disabled={!connected} onChange={(e) => choose(e.target.value as LanguageChoice)}>
        <option value="off">Tắt</option>
        <option value="vi">Tiếng Việt</option>
        <option value="en">English</option>
      </select>
    </label>
  )
}
