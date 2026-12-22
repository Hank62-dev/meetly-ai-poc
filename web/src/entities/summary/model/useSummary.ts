import { useRoomContext } from '@livekit/components-react'
import { parseSummary, SUMMARY_TOPIC, type Summary } from '@poc/protocol'
import { useEffect, useState } from 'react'

export function useSummary(): Summary | null {
  const room = useRoomContext()
  const [summary, setSummary] = useState<Summary | null>(null)

  useEffect(() => {
    room.registerTextStreamHandler(SUMMARY_TOPIC, async (reader, sender) => {
      if (!room.remoteParticipants.get(sender.identity)?.isAgent) return
      const next = parseSummary(await reader.readAll())
      if (next) setSummary((current) => (current && current.generatedAt > next.generatedAt ? current : next))
    })
    return () => room.unregisterTextStreamHandler(SUMMARY_TOPIC)
  }, [room])

  return summary
}
