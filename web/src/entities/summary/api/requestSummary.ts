import { SUMMARIZE_RPC, summarizeReplySchema, type SummarizeReply } from '@poc/protocol'
import type { Room } from 'livekit-client'

/** `final`: trợ lý sắp ra khỏi phòng, lấy cả những câu vừa nói. */
export async function requestSummary(room: Room, agentIdentity: string, final = false): Promise<SummarizeReply> {
  const reply = await room.localParticipant.performRpc({
    destinationIdentity: agentIdentity,
    method: SUMMARIZE_RPC,
    payload: final ? 'final' : '',
    responseTimeout: 40_000,
  })
  return summarizeReplySchema.parse(reply)
}
