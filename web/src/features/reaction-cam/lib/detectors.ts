import type { Features, Hand, Box } from '../model/rules'

const WASM = '/mediapipe/wasm'

/** Đọc một khung: lần này xem mặt, lần sau xem tay, để không tốn gấp đôi trong một khung. */
export type Detectors = { face(frame: VideoFrame, now: number): { face: Box | null; jawOpen: number }; hands(frame: VideoFrame, now: number): Hand[] }

let loading: Promise<Detectors> | undefined

/** Model nặng chừng 12 MB: chỉ tải khi có người bật, và chỉ tải một lần. */
export function loadDetectors(): Promise<Detectors> {
  loading ??= create().catch((error) => {
    loading = undefined
    throw error
  })
  return loading
}

async function create(): Promise<Detectors> {
  const vision = await import('@mediapipe/tasks-vision')
  const files = await vision.FilesetResolver.forVisionTasks(WASM)
  const options = (model: string) => ({ baseOptions: { modelAssetPath: `/mediapipe/${model}`, delegate: 'GPU' as const }, runningMode: 'VIDEO' as const })
  const [faces, gestures] = await Promise.all([
    vision.FaceLandmarker.createFromOptions(files, { ...options('face_landmarker.task'), outputFaceBlendshapes: true }),
    vision.GestureRecognizer.createFromOptions(files, { ...options('gesture_recognizer.task'), numHands: 2 }),
  ])

  // Lần đọc đầu phải dựng shader, mất vài giây: làm nháp trên ảnh trống để camera không đứng hình.
  const blank = new OffscreenCanvas(640, 360)
  blank.getContext('2d')!.fillRect(0, 0, 640, 360)
  faces.detectForVideo(blank as unknown as HTMLCanvasElement, performance.now())
  gestures.recognizeForVideo(blank as unknown as HTMLCanvasElement, performance.now())

  return {
    face(frame, now) {
      const result = faces.detectForVideo(frame as unknown as HTMLVideoElement, now)
      const points = result.faceLandmarks[0]
      if (!points) return { face: null, jawOpen: 0 }
      const xs = points.map((p) => p.x * frame.displayWidth)
      const ys = points.map((p) => p.y * frame.displayHeight)
      const x = Math.min(...xs), y = Math.min(...ys)
      const jawOpen = result.faceBlendshapes?.[0]?.categories.find((c) => c.categoryName === 'jawOpen')?.score ?? 0
      return { face: { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }, jawOpen }
    },
    hands(frame, now): Features['hands'] {
      const result = gestures.recognizeForVideo(frame as unknown as HTMLVideoElement, now)
      return result.landmarks.map((points, i) => ({
        gesture: result.gestures[i]?.[0]?.categoryName ?? 'None',
        // z của MediaPipe cùng thang với x, nên nhân chung bề rộng.
        points: points.map((p) => ({ x: p.x * frame.displayWidth, y: p.y * frame.displayHeight, z: p.z * frame.displayWidth })),
      }))
    },
  }
}
