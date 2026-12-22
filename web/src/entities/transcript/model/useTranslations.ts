import { useRoomContext } from '@livekit/components-react'
import { parseTranslation, TRANSLATION_TOPIC, type Translation } from '@poc/protocol'
import { useEffect, useState } from 'react'
import { acknowledge } from './acknowledge'

export const translationKey = (segmentId: string, lang: string) => `${segmentId}:${lang}`

export function useTranslations(): ReadonlyMap<string, Translation> {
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

  return translations
}
