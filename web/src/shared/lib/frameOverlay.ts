/** Thứ vẽ đè lên camera trước khi gửi đi. Bộ xử lý hình gọi cho từng khung. */
export type FrameOverlay = {
  /** Xem khung gốc (chưa thay nền). Không giữ lại, không đóng khung. */
  analyze(frame: VideoFrame): void
  /** false thì khung được gửi nguyên, không tốn công vẽ lại. */
  visible(): boolean
  draw(context: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D, width: number, height: number): void
}
