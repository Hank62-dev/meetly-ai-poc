import { useRoomContext } from '@livekit/components-react'
import { parseTranslation, TRANSLATION_TOPIC, type Translation } from '@poc/protocol'
import { useCallback, useEffect, useState } from 'react'
import { acknowledge } from './acknowledge'

export const translationKey = (segmentId: string, lang: string) => `${segmentId}:${lang}`

export function useTranslations() {
  const room = useRoomContext()
  const [translations, setTranslations] = useState<ReadonlyMap<string, Translation>>(new Map())

  useEffect(() => {
    room.registerTextStreamHandler(TRANSLATION_TOPIC, async (reader, sender) => {
      if (!room.remoteParticipants.get(sender.identity)?.isAgent) return
      const next = parseTranslation(await reader.readAll())
      if (!next) return
      setTranslations((current) => new Map(current).set(translationKey(next.segmentId, next.lang), next))
      if (next.text) acknowledge(room, sender.identity, next.segmentId, 'translation')
    })
    return () => room.unregisterTextStreamHandler(TRANSLATION_TOPIC)
  }, [room])

  const restore = useCallback((older: Translation[]) => setTranslations((current) =>
    // Bản đang có mới hơn bản cũ gửi lại.
    new Map([...older.map((t) => [translationKey(t.segmentId, t.lang), t] as const), ...current])), [])
  return [translations as ReadonlyMap<string, Translation>, restore] as const
}
