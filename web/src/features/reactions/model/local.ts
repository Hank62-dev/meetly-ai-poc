import type { Reaction } from '@poc/protocol'

/** Server không gửi lại cho chính người bấm, nên tự báo cho lớp hiển thị. */
export const listeners = new Set<(emoji: Reaction) => void>()
