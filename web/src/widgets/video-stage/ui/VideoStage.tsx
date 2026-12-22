import { GridLayout, TrackLoop, useTracks } from '@livekit/components-react'
import { Track } from 'livekit-client'
import { ReactionLayer } from '@/features/reactions'
import { ParticipantCard } from './ParticipantCard'

export function VideoStage() {
  // Trợ lý không có hình, không chiếm một ô trong lưới.
  const tracks = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }, { source: Track.Source.ScreenShare, withPlaceholder: false }],
    { onlySubscribed: false },
  ).filter((t) => !t.participant.isAgent)
  const cameras = tracks.filter((t) => t.source === Track.Source.Camera)
  const screen = tracks.findLast((t) => t.source === Track.Source.ScreenShare)

  return (
    <div className="stage">
      {screen ? (
        <div className="sharing">
          <div className="share-main"><TrackLoop tracks={[screen]}><ParticipantCard /></TrackLoop></div>
          <div className="share-strip"><TrackLoop tracks={cameras}><ParticipantCard /></TrackLoop></div>
        </div>
      ) : (
        <GridLayout tracks={cameras}>
          <ParticipantCard />
        </GridLayout>
      )}
      <ReactionLayer />
    </div>
  )
}
