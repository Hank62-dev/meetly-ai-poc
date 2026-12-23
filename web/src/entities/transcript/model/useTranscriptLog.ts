import { useRoomContext } from '@livekit/components-react'
import { parseTranscript, TRANSCRIPT_TOPIC, upsertTranscript, type Transcript } from '@poc/protocol'
import { useCallback, useEffect, useState } from 'react'
import { acknowledge } from './acknowledge'

/** `restore` nạp các câu cũ agent gửi lại. */
export function useTranscriptLog() {
  const room = useRoomContext()
  const [log, setLog] = useState<Transcript[]>([])

  useEffect(() => {
    room.registerTextStreamHandler(TRANSCRIPT_TOPIC, async (reader, sender) => {
      // Người trong phòng cũng gửi được topic này, chỉ tin agent.
      if (!room.remoteParticipants.get(sender.identity)?.isAgent) return
      const line = parseTranscript(await reader.readAll())
      if (!line) return
      setLog((current) => upsertTranscript(current, line))
      if (line.isFinal) acknowledge(room, sender.identity, line.segmentId, 'caption')
    })
    return () => room.unregisterTextStreamHandler(TRANSCRIPT_TOPIC)
  }, [room])

  const restore = useCallback((lines: Transcript[]) => setLog((current) => lines.reduce(upsertTranscript, current)), [])
  return [log, restore] as const
}
