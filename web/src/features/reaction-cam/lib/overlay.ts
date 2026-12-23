import type { FrameOverlay } from '@/shared/lib/frameOverlay'
import { createDebounce } from '../model/debounce'
import { detect, type Box, type Features, type Gesture } from '../model/rules'
import type { Detectors } from './detectors'

const EVERY_MS = 70
const HOLD_FACE_MS = 500
const MANUAL_MS = 3000

export type CamStats = { gesture: Gesture | null; jawOpen: number; hands: number; face: boolean; fps: number; detectMs: number }

export type ReactionOverlay = FrameOverlay & {
  /** Bật một meme bằng tay trong vài giây. */
  trigger(gesture: Gesture): void
  stats(): CamStats
}

export function createReactionOverlay(
  detectors: Detectors,
  settings: () => { enabled: ReadonlySet<Gesture>; images: ReadonlyMap<Gesture, ImageBitmap> },
): ReactionOverlay {
  const debounce = createDebounce<Gesture>()
  const features: Features = { face: null, jawOpen: 0, hands: [] }
  let box: Box | null = null
  let seenFaceAt = 0
  let lookedAt = 0
  let turn = 0
  let active: Gesture | null = null
  let manual: { gesture: Gesture; until: number } | null = null
  let frames: number[] = []
  let detectMs = 0

  const current = () => (manual && performance.now() < manual.until ? manual.gesture : active)

  return {
    analyze(frame) {
      const now = performance.now()
      frames.push(now)
      frames = frames.filter((at) => now - at < 1000)
      if (now - lookedAt < EVERY_MS) return
      lookedAt = now
      if (turn++ % 2 === 0) {
        const { face, jawOpen } = detectors.face(frame, now)
        features.jawOpen = jawOpen
        if (face) {
          seenFaceAt = now
          features.face = face
          // Làm mượt để meme không rung theo từng điểm mốc.
          box = box ? { x: (box.x + face.x) / 2, y: (box.y + face.y) / 2, width: (box.width + face.width) / 2, height: (box.height + face.height) / 2 } : face
        } else if (now - seenFaceAt > HOLD_FACE_MS && features.hands.length === 0) {
          features.face = null // đang đưa tay lên che thì vẫn giữ khung mặt cũ
        }
      } else {
        features.hands = detectors.hands(frame, now)
      }
      detectMs = performance.now() - now
      active = debounce(detect(features, settings().enabled), now)
    },
    visible() {
      const gesture = current()
      return gesture !== null && settings().images.has(gesture)
    },
    draw(context, width, height) {
      const image = settings().images.get(current()!)
      if (!image) return
      const size = box ? box.width * 1.6 : height * 0.5
      const x = box ? box.x + box.width / 2 : width / 2
      const y = box ? box.y + box.height / 2 : height / 2
      const scale = size / Math.max(image.width, image.height)
      context.drawImage(image, x - (image.width * scale) / 2, y - (image.height * scale) / 2, image.width * scale, image.height * scale)
    },
    trigger(gesture) {
      manual = { gesture, until: performance.now() + MANUAL_MS }
    },
    stats: () => ({ gesture: current(), jawOpen: features.jawOpen, hands: features.hands.length, face: features.face !== null, fps: frames.length, detectMs }),
  }
}
