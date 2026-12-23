/** Luật nhận diện: hàm thuần, toạ độ tính bằng điểm ảnh, khoảng cách so với bề rộng mặt. */
export type Point = { x: number; y: number; z: number }
export type Box = { x: number; y: number; width: number; height: number }
/** 21 điểm mốc theo thứ tự của MediaPipe và tên cử chỉ nó đoán. */
export type Hand = { points: Point[]; gesture: string }
export type Features = { face: Box | null; jawOpen: number; hands: Hand[] }

/** Theo thứ tự ưu tiên: luật khắt khe đứng trước. Chín cái đầu cũng là phím 1-9. */
export const GESTURES = ['timeout', 'pray', 'heart', 'head', 'eyes', 'mouth', 'like', 'dislike', 'victory', 'wave', 'point', 'shocked'] as const
export type Gesture = (typeof GESTURES)[number]

const WRIST = 0, THUMB_TIP = 4, INDEX_BASE = 5, INDEX_JOINT = 6, INDEX_TIP = 8, MIDDLE_BASE = 9, MIDDLE_TIP = 12, PINKY_BASE = 17
const OTHER_FINGERS = [[12, 10], [16, 14], [20, 18]] as const

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const centerOf = (box: Box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2, z: 0 })
const palm = ({ points }: Hand): Point => {
  const at = [points[WRIST]!, points[INDEX_BASE]!, points[PINKY_BASE]!]
  return { x: at.reduce((s, p) => s + p.x, 0) / 3, y: at.reduce((s, p) => s + p.y, 0) / 3, z: 0 }
}
const inside = (p: Point, box: Box) => p.x >= box.x && p.x <= box.x + box.width && p.y >= box.y && p.y <= box.y + box.height

/** Hướng từ cổ tay tới đầu ngón giữa. */
const isUpright = ({ points }: Hand) => points[WRIST]!.y - points[MIDDLE_TIP]!.y > Math.abs(points[MIDDLE_TIP]!.x - points[WRIST]!.x) * 1.5
const isFlat = ({ points }: Hand) => Math.abs(points[MIDDLE_TIP]!.x - points[WRIST]!.x) > Math.abs(points[MIDDLE_TIP]!.y - points[WRIST]!.y) * 1.5

/** Một tay ngang đặt trên đầu một tay dọc. */
function isTimeout(face: Box, hands: Hand[]) {
  const up = hands.find(isUpright)
  const flat = hands.find(isFlat)
  return !!up && !!flat && distance(up.points[MIDDLE_TIP]!, palm(flat)) < face.width * 0.5
}

function isPraying(face: Box, hands: Hand[]) {
  const [a, b] = hands
  if (a && b) {
    const together = (i: number, max: number) => distance(a.points[i]!, b.points[i]!) < face.width * max
    return isUpright(a) && isUpright(b) && together(WRIST, 0.6) && together(MIDDLE_TIP, 0.4)
  }
  // Áp hai lòng bàn tay thì model thường chỉ thấy một tay, nhìn nghiêng nên rất hẹp, ở giữa dưới mặt.
  if (!a) return false
  const size = distance(a.points[WRIST]!, a.points[MIDDLE_BASE]!)
  const at = palm(a)
  return isUpright(a) && distance(a.points[INDEX_BASE]!, a.points[PINKY_BASE]!) < size * 0.4
    && distance(a.points[WRIST]!, a.points[MIDDLE_TIP]!) > size * 1.5
    && Math.abs(at.x - centerOf(face).x) < face.width * 0.6 && at.y > face.y + face.height * 0.6
}

function isCoveringEyes(face: Box, hands: Hand[]) {
  const eyes: Box = { x: face.x + face.width * 0.1, y: face.y + face.height * 0.15, width: face.width * 0.8, height: face.height * 0.35 }
  // Che miệng thì đầu ngón cũng với tới mắt, nên khớp gốc ngón phải cao hơn mũi.
  return hands.some(({ points }) => (points[INDEX_BASE]!.y + points[PINKY_BASE]!.y) / 2 < face.y + face.height * 0.55
    && points.filter((p) => inside(p, eyes)).length >= 5)
}

function isHeart(face: Box, hands: Hand[]) {
  const [a, b] = hands
  if (!a || !b) return false
  const near = face.width * 0.35
  return distance(a.points[THUMB_TIP]!, b.points[THUMB_TIP]!) < near && distance(a.points[INDEX_TIP]!, b.points[INDEX_TIP]!) < near
}

function isHoldingHead(face: Box, hands: Hand[]) {
  if (hands.length < 2) return false
  const center = centerOf(face)
  const offsets = hands.map(palm).filter((p) => p.y < face.y + face.height * 0.7).map((p) => (p.x - center.x) / face.width)
  return offsets.some((x) => x < -0.4 && x > -1.3) && offsets.some((x) => x > 0.4 && x < 1.3)
}

function isCoveringMouth(face: Box, hands: Hand[]) {
  const mouth: Box = { x: face.x + face.width * 0.2, y: face.y + face.height * 0.6, width: face.width * 0.6, height: face.height * 0.35 }
  return hands.some(({ points }) => points.filter((p) => inside(p, mouth)).length >= 3)
}

/** Chỉ thẳng vào ống kính: ngón trỏ trông ngắn lại và đầu ngón gần máy hơn gốc, các ngón khác gập. */
function isPointingAtCamera({ points }: Hand) {
  const size = distance(points[WRIST]!, points[MIDDLE_BASE]!)
  const folded = OTHER_FINGERS.every(([tip, joint]) => distance(points[WRIST]!, points[tip]!) < distance(points[WRIST]!, points[joint]!) * 1.1)
  const foreshortened = distance(points[INDEX_BASE]!, points[INDEX_TIP]!) < size * 0.6
  const closer = points[INDEX_BASE]!.z - points[INDEX_TIP]!.z > size * 0.35
  // Ngón trỏ không được gập như những ngón kia.
  const extended = points[INDEX_TIP]!.z < points[INDEX_JOINT]!.z
  return folded && foreshortened && closer && extended
}

export function detect({ face, jawOpen, hands }: Features, enabled: ReadonlySet<Gesture> = new Set(GESTURES)): Gesture | null {
  if (!face) return null
  const center = centerOf(face)
  const shows = (name: string) => hands.some((hand) => hand.gesture === name && !inside(palm(hand), face))
  const rules: Record<Gesture, () => boolean> = {
    timeout: () => isTimeout(face, hands),
    pray: () => isPraying(face, hands),
    eyes: () => isCoveringEyes(face, hands),
    like: () => shows('Thumb_Up'),
    dislike: () => shows('Thumb_Down'),
    victory: () => shows('Victory'),
    heart: () => isHeart(face, hands),
    head: () => isHoldingHead(face, hands),
    mouth: () => isCoveringMouth(face, hands),
    wave: () => shows('Open_Palm'),
    point: () => hands.some(isPointingAtCamera),
    shocked: () => jawOpen > 0.5 && !hands.some((hand) => distance(palm(hand), center) < face.width),
  }
  return GESTURES.find((gesture) => enabled.has(gesture) && rules[gesture]()) ?? null
}
