import { createAudioAnalyser, createLocalAudioTrack, type LocalAudioTrack } from 'livekit-client'
import { useEffect, useState } from 'react'

/** Vạch báo mic đang thu, để biết chọn đúng mic trước khi vào phòng. */
export function MicLevel({ deviceId, onReady }: { deviceId: string; onReady: () => void }) {
  const [level, setLevel] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let stopped = false
    let stop = () => {}
    createLocalAudioTrack(deviceId ? { deviceId } : {})
      .then((track: LocalAudioTrack) => {
        if (stopped) return track.stop()
        const { calculateVolume, analyser, cleanup } = createAudioAnalyser(track)
        // Mở thẳng bằng liên kết thì trình duyệt giữ AudioContext tạm dừng tới khi người dùng chạm vào trang.
        const resume = () => void (analyser.context as AudioContext).resume()
        window.addEventListener('pointerdown', resume)
        const timer = setInterval(() => setLevel(calculateVolume()), 100)
        setFailed(false)
        onReady()
        stop = () => {
          clearInterval(timer)
          window.removeEventListener('pointerdown', resume)
          void cleanup()
          track.stop()
        }
      })
      .catch(() => setFailed(true))
    return () => {
      stopped = true
      stop()
    }
  }, [deviceId, onReady])

  if (failed) return <p className="error">Không mở được mic. Kiểm tra quyền của trình duyệt.</p>
  return (
    <div className="mic-level" role="img" aria-label="Mức âm thanh mic">
      <i style={{ width: `${Math.min(100, Math.round(level * 250))}%` }} />
    </div>
  )
}
