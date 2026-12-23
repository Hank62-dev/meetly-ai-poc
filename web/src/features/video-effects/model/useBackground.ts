import { useLocalParticipant } from '@livekit/components-react'
import type { BackgroundProcessorWrapper, SwitchBackgroundProcessorOptions } from '@livekit/track-processors'
import type { LocalVideoTrack } from 'livekit-client'
import { useEffect, useRef, useState } from 'react'
import type { FrameOverlay } from '@/shared/lib/frameOverlay'
import { overlayTransformer } from '../lib/overlayProcessor'

/** 'none', 'blur-light', 'blur-strong' hoặc đường dẫn ảnh nền. */
export type Background = string

const ASSETS = { tasksVisionFileSet: '/mediapipe/wasm', modelAssetPath: '/mediapipe/selfie_segmenter.tflite' }

const optionsOf = (background: Background): SwitchBackgroundProcessorOptions =>
  background.startsWith('blur')
    ? { mode: 'background-blur', blurRadius: background === 'blur-strong' ? 20 : 8 }
    : { mode: 'virtual-background', imagePath: background }

/** Cũng là chỗ gắn lớp phủ (meme): camera chỉ có một bộ xử lý nên phải cùng một nơi quản. */
export function useBackground(overlay: FrameOverlay | null, onOverlayError: () => void) {
  const { cameraTrack, isCameraEnabled } = useLocalParticipant()
  const track = cameraTrack?.track as LocalVideoTrack | undefined
  const [background, setBackground] = useState<Background>('none')
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle')
  const processor = useRef<BackgroundProcessorWrapper | null>(null)
  // Các lần đổi phải chạy nối đuôi nhau, không thì hai bộ xử lý giẫm lên nhau.
  const queue = useRef(Promise.resolve())
  const fail = useRef(onOverlayError)
  useEffect(() => { fail.current = onOverlayError })

  useEffect(() => {
    if (!track || !isCameraEnabled) return
    queue.current = queue.current.then(async () => {
      try {
        if (overlay) {
          setStatus('loading')
          const { BackgroundTransformer, ProcessorWrapper } = await import('@livekit/track-processors')
          if (!ProcessorWrapper.isSupported) throw new Error('Trình duyệt không hỗ trợ')
          let inner = null
          if (background !== 'none') {
            const options = optionsOf(background)
            inner = new BackgroundTransformer({
              ...(options.mode === 'background-blur' ? { blurRadius: options.blurRadius } : options.mode === 'virtual-background' ? { imagePath: options.imagePath } : {}),
              assetPaths: ASSETS,
            })
          }
          await track.setProcessor(new ProcessorWrapper(overlayTransformer(overlay, inner), 'meetly-effects'))
          processor.current = null
        } else if (background === 'none') {
          if (track.getProcessor()) await track.stopProcessor()
          processor.current = null
        } else if (processor.current && track.getProcessor() === processor.current) {
          await processor.current.switchTo(optionsOf(background))
        } else {
          setStatus('loading')
          // Thư viện nặng, chỉ tải khi có người dùng tới.
          const { BackgroundProcessor, supportsBackgroundProcessors } = await import('@livekit/track-processors')
          if (!supportsBackgroundProcessors()) throw new Error('Trình duyệt không hỗ trợ')
          const created = BackgroundProcessor({ ...optionsOf(background), assetPaths: ASSETS })
          await track.setProcessor(created)
          processor.current = created
        }
        setStatus('idle')
      } catch (error) {
        console.warn('Không đổi được hiệu ứng camera', error)
        if (overlay) fail.current()
        setBackground('none')
        setStatus('failed')
      }
    })
  }, [track, isCameraEnabled, background, overlay])

  return { background, setBackground, status, cameraOn: isCameraEnabled }
}
