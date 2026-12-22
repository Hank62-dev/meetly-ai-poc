import type { ReactNode } from 'react'
import { Logo } from '@/shared/ui/Logo'
import { ThemeToggle } from '@/shared/ui/ThemeToggle'

export function AppHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="app-header">
      <Logo />
      <div className="header-actions">
        {children}
        <ThemeToggle />
      </div>
    </header>
  )
}
