import { useState } from 'react'
import { recall, remember } from '@/shared/lib/storage'

export type LayoutMode = 'auto' | 'grid' | 'sidebar' | 'spotlight'
export type LayoutPrefs = { mode: LayoutMode; maxTiles: number; hideSelf: boolean; fit: boolean; mirror: boolean }

export const MODES: { id: LayoutMode; label: string }[] = [
  { id: 'auto', label: 'Tự động' },
  { id: 'grid', label: 'Lưới' },
  { id: 'sidebar', label: 'Thanh bên' },
  { id: 'spotlight', label: 'Tiêu điểm' },
]
export const TILE_LIMITS = [4, 9, 16, 25]

const DEFAULTS: LayoutPrefs = { mode: 'auto', maxTiles: 16, hideSelf: false, fit: false, mirror: true }

function load(): LayoutPrefs {
  try {
    const saved = { ...DEFAULTS, ...(JSON.parse(recall('layout') || '{}') as Partial<LayoutPrefs>) }
    if (!MODES.some((m) => m.id === saved.mode)) saved.mode = DEFAULTS.mode
    if (!TILE_LIMITS.includes(saved.maxTiles)) saved.maxTiles = DEFAULTS.maxTiles
    return saved
  } catch {
    return DEFAULTS
  }
}

/** Cách xem là của riêng từng người, nhớ cho lần sau. */
export function useLayoutPrefs() {
  const [prefs, setPrefs] = useState(load)
  const change = (patch: Partial<LayoutPrefs>) => {
    const next = { ...prefs, ...patch }
    remember('layout', JSON.stringify(next))
    setPrefs(next)
  }
  return [prefs, change] as const
}
