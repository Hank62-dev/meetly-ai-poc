import { Moon, Sun } from '@/shared/ui/icons'
import { useState } from 'react'

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  function toggle() {
    document.documentElement.classList.toggle('dark', !dark)
    try {
      localStorage.setItem('meetly-theme', dark ? 'light' : 'dark')
    } catch {
      // không nhớ được thì thôi
    }
    setDark(!dark)
  }

  const label = dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
  return (
    <button type="button" className="btn btn-ghost btn-icon" onClick={toggle} aria-label={label} title={label}>
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </button>
  )
}
