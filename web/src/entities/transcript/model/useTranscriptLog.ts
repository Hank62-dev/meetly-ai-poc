import { useRoomContext } from '@livekit/components-react'
import { parseTranscript, TRANSCRIPT_TOPIC, upsertTranscript, type Transcript } from '@poc/protocol'
import { useEffect, useState } from 'react'

export function useTranscriptLog(): Transcript[] {
  const room = useRoomContext()
  const [log, setLog] = useState<Transcript[]>([])

  useEffect(() => {
    room.registerTextStreamHandler(TRANSCRIPT_TOPIC, async (reader, sender) => {
      // Người trong phòng cũng gửi được topic này, chỉ tin agent.
      if (!room.remoteParticipants.get(sender.identity)?.isAgent) return
      const line = parseTranscript(await reader.readAll())
      if (line) setLog((current) => upsertTranscript(current, line))
    })
    return () => room.unregisterTextStreamHandler(TRANSCRIPT_TOPIC)
  }, [room])

  return log
}
