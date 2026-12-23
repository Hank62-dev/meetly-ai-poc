import { Check, ChevronDown } from '@/shared/ui/icons'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

export type SelectOption = { value: string; label: string }

type Props = { label: string; options: SelectOption[]; value: string; onChange: (value: string) => void }

/** Thay cho <select>: danh sách của trình duyệt không đổi được giao diện. */
export function Select({ label, options, value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const current = options.find((o) => o.value === value) ?? options[0]

  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()
  }, [open])

  function choose(next: string) {
    onChange(next)
    setOpen(false)
    trigger.current?.focus()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      trigger.current?.focus()
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    if (!open) return setOpen(true)
    const items = [...root.current!.querySelectorAll<HTMLElement>('[role="option"]')]
    const next = items.indexOf(document.activeElement as HTMLElement) + (event.key === 'ArrowDown' ? 1 : -1)
    items[(next + items.length) % items.length]?.focus()
  }

  return (
    <div
      ref={root}
      className="select"
      onKeyDown={onKeyDown}
      // Chuyển tiêu điểm ra ngoài thì đóng.
      onBlur={(e) => !root.current?.contains(e.relatedTarget) && setOpen(false)}
    >
      <button ref={trigger} type="button" className="select-trigger" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${current?.label}`} onClick={() => setOpen(!open)}>
        <span>{current?.label}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <ul className="card select-list" role="listbox" aria-label={label}>
          {options.map((option) => (
            <li key={option.value}>
              <button type="button" role="option" aria-selected={option.value === current?.value} onClick={() => choose(option.value)}>
                <span>{option.label}</span>
                {option.value === current?.value && <Check aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
