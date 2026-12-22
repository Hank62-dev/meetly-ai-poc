import { useConnectionState, useRoomContext } from '@livekit/components-react'
import { TRANSLATE_ATTRIBUTE, type TargetLanguage } from '@poc/protocol'
import { ConnectionState } from 'livekit-client'
import { useEffect } from 'react'

export type LanguageChoice = TargetLanguage | 'off'

const OPTIONS: { value: LanguageChoice; label: string }[] = [
  { value: 'off', label: 'Tắt' },
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'en', label: 'English' },
]

type Props = { value: LanguageChoice; onChange: (value: LanguageChoice) => void; onError: (failed: boolean) => void }

export function LanguagePicker({ value, onChange, onError }: Props) {
  const room = useRoomContext()
  const connected = useConnectionState() === ConnectionState.Connected

  // Gửi cả lựa chọn nhớ từ lần trước, nhưng chỉ sau khi kết nối xong: sớm hơn thì SDK bỏ qua.
  useEffect(() => {
    if (!connected) return
    room.localParticipant
      .setAttributes({ [TRANSLATE_ATTRIBUTE]: value })
      .then(() => onError(false))
      .catch(() => onError(true))
  }, [connected, room, value, onError])

  return (
    <fieldset className="segmented">
      <legend>Dịch sang</legend>
      {OPTIONS.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name="translate-to"
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
