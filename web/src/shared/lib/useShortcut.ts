import { useEffect, useEffectEvent } from 'react'

const TYPING = 'textarea, select, [contenteditable="true"], input:not([type="radio"]):not([type="checkbox"])'

/** Phím tắt một chữ. Bỏ qua khi đang gõ, giữ phím hoặc kèm Ctrl, Alt, Cmd. */
export function useShortcut(key: string, run: () => void) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target instanceof Element && event.target.matches(TYPING)) return
    if (event.key.toLowerCase() !== key) return
    event.preventDefault()
    run()
  })

  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
