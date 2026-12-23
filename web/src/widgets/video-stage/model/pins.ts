import type { TrackReferenceOrPlaceholder } from '@livekit/components-react'
import { createContext } from 'react'

export const MAX_PINS = 4

export const tileKey = (track: TrackReferenceOrPlaceholder) => `${track.participant.identity}:${track.source}`

export const Pins = createContext<{ pinned: string[]; toggle: (key: string) => void }>({ pinned: [], toggle: () => {} })
