/** Để trống khi chạy local: Vite proxy /api sang cổng 5080. */
export const API_URL: string = import.meta.env.VITE_API_URL ?? ''
/** Bản deploy đòi mã truy cập và API gói free có thể đang ngủ. */
export const IS_DEPLOYED = API_URL !== ''
