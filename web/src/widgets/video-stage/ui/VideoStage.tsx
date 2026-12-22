import { GridLayout, useTracks } from '@livekit/components-react'
import { Track } from 'livekit-client'
import { ParticipantCard } from './ParticipantCard'

export function VideoStage() {
  // Trợ lý không có hình, không chiếm một ô trong lưới.
  const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }], { onlySubscribed: false })
    .filter((t) => !t.participant.isAgent)

  return (
    <div className="stage">
      <GridLayout tracks={tracks}>
        <ParticipantCard />
      </GridLayout>
    </div>
  )
}
