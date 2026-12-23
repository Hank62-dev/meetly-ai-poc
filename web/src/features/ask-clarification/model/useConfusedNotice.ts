import { useRoomContext } from '@livekit/components-react'
import { CONFUSED_TOPIC, confusedSchema, parseWith } from '@poc/protocol'
import { useEffect } from 'react'
import { toast } from '@/shared/lib/toast'

/** Báo cho người nói có bao nhiêu người chưa hiểu một câu, không nói là ai. */
export function useConfusedNotice() {
  const room = useRoomContext()

  useEffect(() => {
    room.registerTextStreamHandler(CONFUSED_TOPIC, async (reader, sender) => {
      if (!room.remoteParticipants.get(sender.identity)?.isAgent) return
      const confused = parseWith(confusedSchema, await reader.readAll())
      if (!confused) return
      toast.warning(`${confused.count} người chưa hiểu câu bạn vừa nói`, {
        id: `confused-${confused.segmentId}`,
        description: confused.text,
        duration: 10_000,
      })
    })
    return () => room.unregisterTextStreamHandler(CONFUSED_TOPIC)
  }, [room])
}
