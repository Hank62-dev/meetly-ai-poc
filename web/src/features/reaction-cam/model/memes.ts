import type { Gesture } from './rules'

export const GESTURE_INFO: Record<Gesture, { label: string; hint: string; image: string }> = {
  timeout: { label: 'Tạm dừng', hint: 'Hai tay ghép chữ T', image: '/emoji/timeout.png' },
  pray: { label: 'Chắp tay lạy', hint: 'Chắp hai tay trước ngực', image: '/emoji/pray.png' },
  eyes: { label: 'Che mắt', hint: 'Lấy tay che mắt', image: '/emoji/facepalm.png' },
  like: { label: 'Thích', hint: 'Giơ ngón cái lên', image: '/emoji/like.png' },
  dislike: { label: 'Không thích', hint: 'Chĩa ngón cái xuống', image: '/emoji/dislike.png' },
  victory: { label: 'Chữ V', hint: 'Giơ hai ngón', image: '/emoji/victory.png' },
  heart: { label: 'Thả tim', hint: 'Hai tay ghép hình tim', image: '/emoji/heart.png' },
  head: { label: 'Ôm đầu', hint: 'Hai tay hai bên đầu', image: '/emoji/head.png' },
  mouth: { label: 'Che miệng', hint: 'Đưa tay che miệng', image: '/emoji/mouth.png' },
  wave: { label: 'Giơ bàn tay', hint: 'Xòe tay bên cạnh mặt', image: '/emoji/wave.png' },
  point: { label: 'Chỉ vào camera', hint: 'Chỉ thẳng vào ống kính', image: '/emoji/point.png' },
  shocked: { label: 'Ngạc nhiên', hint: 'Há miệng', image: '/emoji/wow.png' },
}

const MAX_SIDE = 320

/** Thu nhỏ ảnh người dùng chọn để vừa chỗ lưu của trình duyệt. */
export async function shrinkImage(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/webp', 0.85)
}

export async function loadImage(url: string): Promise<ImageBitmap> {
  const image = new Image()
  image.src = url
  await image.decode()
  return createImageBitmap(image)
}
