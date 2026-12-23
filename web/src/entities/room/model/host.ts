import { recall, remember } from '@/shared/lib/storage'

/** Chìa khóa chủ phòng nằm trên trình duyệt đã tạo phòng. API mới là bên quyết định nó đúng hay không. */
export const hostKeyOf = (room: string) => recall(`host:${room}`)
export const keepHostKey = (room: string, key: string) => remember(`host:${room}`, key)
