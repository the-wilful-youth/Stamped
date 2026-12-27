import type { KeyboardEvent } from 'react'
import type { MapView } from '../../domain/types'
import { segmentClass } from './labels'

const options: { value: MapView; label: string }[] = [
  { value: 'india', label: 'India' },
  { value: 'world', label: 'World' },
]

export default function ViewToggle({ value, onChange }: { value: MapView; onChange: (v: MapView) => void }) {
  // Radio-group keyboard pattern: arrows move selection, only the checked option is tabbable.
  const onKeyDown = (e: KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const next = options.find((o) => o.value !== value)!
    onChange(next.value)
    ;(e.currentTarget.querySelector(`[data-value="${next.value}"]`) as HTMLElement | null)?.focus()
  }
  return (
    <div role="radiogroup" aria-label="Map view" onKeyDown={onKeyDown} className="flex gap-1 rounded-md bg-surface/90 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          data-value={o.value}
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={segmentClass(value === o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
