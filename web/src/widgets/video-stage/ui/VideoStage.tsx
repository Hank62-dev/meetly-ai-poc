import { TrackLoop, useSpeakingParticipants, useTracks, useVisualStableUpdate, type TrackReferenceOrPlaceholder } from '@livekit/components-react'
import { Track } from 'livekit-client'
import { useState, type CSSProperties } from 'react'
import type { LayoutPrefs } from '@/features/change-layout'
import { ReactionLayer } from '@/features/reactions'
import { MAX_PINS, Pins, tileKey } from '../model/pins'
import { ParticipantCard } from './ParticipantCard'

export function VideoStage({ prefs }: { prefs: LayoutPrefs }) {
  const [pinned, setPinned] = useState<string[]>([])
  const [speaker, setSpeaker] = useState('')
  // Trợ lý không có hình, không chiếm một ô trong lưới.
  const all = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }, { source: Track.Source.ScreenShare, withPlaceholder: false }],
    { onlySubscribed: false },
  ).filter((t) => !t.participant.isAgent)
  // Ẩn ô của mình chỉ khi còn người khác, không để khung trống.
  const others = all.filter((t) => !(t.participant.isLocal && t.source === Track.Source.Camera))
  const tracks = prefs.hideSelf && others.length ? others : all

  // Nhớ người vừa nói, để khung tiêu điểm không nhảy đi mỗi khi có khoảng lặng.
  const talking = useSpeakingParticipants().find((p) => !p.isLocal && !p.isAgent)?.identity
  if (talking && talking !== speaker) setSpeaker(talking)

  const toggle = (key: string) =>
    setPinned((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key].slice(-MAX_PINS)))
  const pins = tracks.filter((t) => pinned.includes(tileKey(t)))
  const screen = tracks.findLast((t) => t.source === Track.Source.ScreenShare)

  function mainTiles(): TrackReferenceOrPlaceholder[] {
    if (prefs.mode === 'grid') return []
    if (pins.length) return pins
    if (screen) return [screen]
    if (prefs.mode === 'auto') return []
    const fallback =
      tracks.find((t) => t.participant.identity === speaker) ?? tracks.find((t) => !t.participant.isLocal) ?? tracks[0]
    return fallback ? [fallback] : []
  }
  const main = mainTiles()
  const rest = tracks.filter((t) => !main.includes(t))

  return (
    <Pins value={{ pinned, toggle }}>
      <div className="stage" data-fit={prefs.fit || undefined} data-mirror={prefs.mirror}>
        {main.length ? (
          <div className="focus" data-side={prefs.mode === 'sidebar' || undefined}>
            <Grid tracks={main} limit={MAX_PINS} />
            {prefs.mode !== 'spotlight' && rest.length > 0 && (
              <div className="focus-strip"><TrackLoop tracks={rest}><ParticipantCard /></TrackLoop></div>
            )}
          </div>
        ) : (
          // Trong lưới, ô đã ghim đứng đầu.
          <Grid tracks={[...pins, ...tracks.filter((t) => !pins.includes(t))]} limit={prefs.maxTiles} />
        )}
        <ReactionLayer />
      </div>
    </Pins>
  )
}

function Grid({ tracks, limit }: { tracks: TrackReferenceOrPlaceholder[]; limit: number }) {
  // Quá số ô thì chừa một ô ghi số người còn lại; người đang nói được đưa vào chỗ nhìn thấy.
  const shown = tracks.length > limit ? limit - 1 : tracks.length
  const stable = useVisualStableUpdate(tracks, shown)
  const hidden = stable.length - shown
  const cells = shown + (hidden > 0 ? 1 : 0)
  const columns = Math.ceil(Math.sqrt(cells))

  return (
    <div className="grid" style={{ '--columns': columns, '--columns-narrow': cells > 2 ? 2 : 1 } as CSSProperties}>
      <TrackLoop tracks={stable.slice(0, shown)}><ParticipantCard /></TrackLoop>
      {hidden > 0 && <div className="tile tile-more">+{hidden} người khác</div>}
    </div>
  )
}
