import { useLocalParticipant } from '@livekit/components-react'
import type { BackgroundProcessorWrapper, SwitchBackgroundProcessorOptions } from '@livekit/track-processors'
import type { LocalVideoTrack } from 'livekit-client'
import { useEffect, useRef, useState } from 'react'

/** 'none', 'blur-light', 'blur-strong' hoặc đường dẫn ảnh nền. */
export type Background = string

const ASSETS = { tasksVisionFileSet: '/mediapipe/wasm', modelAssetPath: '/mediapipe/selfie_segmenter.tflite' }

const optionsOf = (background: Background): SwitchBackgroundProcessorOptions =>
  background.startsWith('blur')
    ? { mode: 'background-blur', blurRadius: background === 'blur-strong' ? 20 : 8 }
    : { mode: 'virtual-background', imagePath: background }

export function useBackground() {
  const { cameraTrack, isCameraEnabled } = useLocalParticipant()
  const track = cameraTrack?.track as LocalVideoTrack | undefined
  const [background, setBackground] = useState<Background>('none')
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle')
  const processor = useRef<BackgroundProcessorWrapper | null>(null)
  // Các lần đổi phải chạy nối đuôi nhau, không thì hai bộ xử lý giẫm lên nhau.
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    if (!track || !isCameraEnabled) return
    queue.current = queue.current.then(async () => {
      try {
        if (background === 'none') {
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
        console.warn('Không đổi được nền', error)
        setBackground('none')
        setStatus('failed')
      }
    })
  }, [track, isCameraEnabled, background])

  return { background, setBackground, status, cameraOn: isCameraEnabled }
}
