import { useCallback, useEffect, useRef, useState } from 'react'
import { recall, remember } from '@/shared/lib/storage'
import { toast } from '@/shared/lib/toast'
import { loadDetectors } from '../lib/detectors'
import { createReactionOverlay, type ReactionOverlay } from '../lib/overlay'
import { GESTURE_INFO, loadImage, shrinkImage } from './memes'
import { GESTURES, type Gesture } from './rules'

const imageKey = (gesture: Gesture) => `meme:${gesture}`

/** Trạng thái của meme theo cử chỉ. `overlay` là null khi tắt hoặc đang tải. */
export function useReactionCam() {
  // Không nhớ bật/tắt: mỗi buổi họp bắt đầu với camera bình thường.
  const [enabled, setEnabled] = useState(false)
  const [overlay, setOverlay] = useState<ReactionOverlay | null>(null)
  const [off, setOff] = useState<ReadonlySet<Gesture>>(() => new Set(recall('memeOff').split(',').filter(Boolean) as Gesture[]))
  const [custom, setCustom] = useState<Partial<Record<Gesture, string>>>(() =>
    Object.fromEntries(GESTURES.map((g) => [g, recall(imageKey(g))]).filter(([, url]) => url)))
  // Bộ xử lý hình đọc qua ref, nên đổi cài đặt có hiệu lực ngay mà không dựng lại.
  const settings = useRef({ enabled: new Set<Gesture>(), images: new Map<Gesture, ImageBitmap>() })

  useEffect(() => {
    settings.current.enabled = new Set(GESTURES.filter((g) => !off.has(g)))
  }, [off])

  useEffect(() => {
    for (const gesture of GESTURES) {
      void loadImage(custom[gesture] ?? GESTURE_INFO[gesture].image)
        .then((image) => settings.current.images.set(gesture, image))
        .catch(() => {})
    }
  }, [custom])

  const fail = useCallback(() => {
    setEnabled(false)
    setOverlay(null)
    toast.error('Máy hoặc trình duyệt này chưa chạy được meme theo cử chỉ.')
  }, [])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void loadDetectors()
      .then((detectors) => { if (!cancelled) setOverlay(createReactionOverlay(detectors, () => settings.current)) })
      .catch((error) => {
        console.warn('Không tải được bộ nhận diện', error)
        if (!cancelled) fail()
      })
    return () => {
      cancelled = true
      setOverlay(null)
    }
  }, [enabled, fail])

  const toggleGesture = (gesture: Gesture) => {
    const next = new Set(off)
    if (!next.delete(gesture)) next.add(gesture)
    remember('memeOff', [...next].join(','))
    setOff(next)
  }

  async function setImage(gesture: Gesture, file: File | null) {
    try {
      const url = file ? await shrinkImage(file) : ''
      remember(imageKey(gesture), url)
      setCustom((current) => ({ ...current, [gesture]: url || undefined }))
    } catch {
      toast.error('Không đọc được ảnh này. Chọn file PNG, JPEG hoặc WebP.')
    }
  }

  return { enabled, setEnabled, overlay, loading: enabled && !overlay, off, toggleGesture, custom, setImage, fail }
}

export type ReactionCam = ReturnType<typeof useReactionCam>
