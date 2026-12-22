/** Nhớ lựa chọn của người dùng. Trình duyệt chặn localStorage thì chỉ là không nhớ. */
export function remember(key: string, value: string): void {
  try {
    localStorage.setItem(`meetly-room:${key}`, value)
  } catch {
    // bỏ qua
  }
}

export function recall(key: string): string {
  try {
    return localStorage.getItem(`meetly-room:${key}`) ?? ''
  } catch {
    return ''
  }
}
