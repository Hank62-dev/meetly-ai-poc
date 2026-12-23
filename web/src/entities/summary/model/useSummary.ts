import { useRoomContext } from '@livekit/components-react'
import { parseSummary, SUMMARY_TOPIC, type Summary } from '@poc/protocol'
import { useCallback, useEffect, useState } from 'react'

export function useSummary() {
  const room = useRoomContext()
  const [summary, setSummary] = useState<Summary | null>(null)

  // Cùng thời điểm thì lấy bản tới sau: đó là bản vừa có người nhận việc.
  const keep = useCallback((next: Summary) => setSummary((current) => (current && current.generatedAt > next.generatedAt ? current : next)), [])

  useEffect(() => {
    room.registerTextStreamHandler(SUMMARY_TOPIC, async (reader, sender) => {
      if (!room.remoteParticipants.get(sender.identity)?.isAgent) return
      const next = parseSummary(await reader.readAll())
      if (next) keep(next)
    })
    return () => room.unregisterTextStreamHandler(SUMMARY_TOPIC)
  }, [room, keep])

  return [summary, keep] as const
}
