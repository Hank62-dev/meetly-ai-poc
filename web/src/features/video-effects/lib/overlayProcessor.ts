import type { BackgroundOptions, BackgroundTransformer, VideoTrackTransformer, VideoTransformerInitOptions } from '@livekit/track-processors'
import type { FrameOverlay } from '@/shared/lib/frameOverlay'

type Sink = TransformStreamDefaultController<VideoFrame>

/**
 * Một track chỉ gắn được một bộ xử lý, nên bộ này làm cả hai việc: thay nền (nhờ bộ của thư viện)
 * rồi vẽ lớp phủ lên trên.
 */
export function overlayTransformer(overlay: FrameOverlay, background: BackgroundTransformer | null): VideoTrackTransformer<BackgroundOptions> {
  let canvas: OffscreenCanvas | HTMLCanvasElement | undefined

  // Đang tháo bộ xử lý thì không gửi được nữa: phải tự đóng khung, không thì rò bộ nhớ.
  const send = (frame: VideoFrame, sink: Sink) => {
    try {
      sink.enqueue(frame)
    } catch {
      frame.close()
    }
  }

  const compose = (source: VideoFrame, sink: Sink) => {
    if (!canvas || !overlay.visible()) return send(source, sink)
    const { displayWidth: width, displayHeight: height, timestamp } = source
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
    const context = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D
    context.drawImage(source, 0, 0, width, height)
    overlay.draw(context, width, height)
    source.close()
    send(new VideoFrame(canvas, { timestamp }), sink)
  }

  const transform = async (frame: VideoFrame, sink: Sink) => {
    try {
      overlay.analyze(frame)
    } catch (error) {
      console.warn('Không nhận diện được khung hình', error)
    }
    if (background) await background.transform(frame, { enqueue: (f: VideoFrame) => compose(f, sink) } as Sink)
    else compose(frame, sink)
  }

  const start = async ({ outputCanvas, inputElement }: VideoTransformerInitOptions) => {
    canvas = outputCanvas
    self.transformer = new TransformStream<VideoFrame, VideoFrame>({ transform })
    await background?.init({ outputCanvas: new OffscreenCanvas(inputElement.videoWidth || 1280, inputElement.videoHeight || 720), inputElement })
  }

  const self: VideoTrackTransformer<BackgroundOptions> = {
    init: start,
    restart: start,
    transform: (frame, sink) => void transform(frame, sink),
    update: () => {},
    destroy: async (options) => {
      await background?.destroy(options)
    },
  }
  return self
}
