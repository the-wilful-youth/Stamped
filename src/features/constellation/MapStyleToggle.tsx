import type { KeyboardEvent } from 'react'
import { segmentClass } from './labels'
import { MAP_STYLES, stepStyle, type MapStyle } from './mapStyle'

/** Basemap choice, rendered inside a MapLibre control slot. Same radio-group pattern as ViewToggle. */
export default function MapStyleToggle({ value, onChange }: { value: MapStyle; onChange: (s: MapStyle) => void }) {
  const onKeyDown = (e: KeyboardEvent) => {
    const next = stepStyle(value, e.key)
    if (!next) return
    e.preventDefault()
    onChange(next)
    ;(e.currentTarget.querySelector(`[data-value="${next}"]`) as HTMLElement | null)?.focus()
  }
  return (
    <div role="radiogroup" aria-label="Map style" onKeyDown={onKeyDown} className="chrome flex gap-0.5 rounded-lg p-1">
      {MAP_STYLES.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          data-value={o.value}
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={`${segmentClass(value === o.value)} px-2! py-1! text-xs!`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
