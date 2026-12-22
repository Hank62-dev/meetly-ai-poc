/** Attribute và topic giữa các trình duyệt với nhau; agent không dùng. */
export const FILTER_ATTRIBUTE = 'ui.filter'
/** Thời điểm giơ tay (epoch ms), chuỗi rỗng là đã hạ. */
export const HAND_ATTRIBUTE = 'ui.hand'
export const REACTION_TOPIC = 'ui.reaction'
export const REACTIONS = ['👍', '❤️', '😂', '👏', '😮', '🎉'] as const
export type Reaction = (typeof REACTIONS)[number]
