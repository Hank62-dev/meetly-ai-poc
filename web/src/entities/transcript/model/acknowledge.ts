import { ACK_TOPIC, type Ack } from '@poc/protocol'
import type { Room } from 'livekit-client'

/** Báo lại cho agent để đo độ trễ tới màn hình. Mất một lần báo không sao. */
export function acknowledge(room: Room, agent: string, segmentId: string, kind: Ack['kind']): void {
  const ack: Ack = { v: 1, segmentId, kind }
  void room.localParticipant
    .sendText(JSON.stringify(ack), { topic: ACK_TOPIC, destinationIdentities: [agent] })
    .catch(() => {})
}
