import type { DestinationStatus, MapFilters } from '../../domain/types'
import { statusDot } from './labels'

const statuses: { value: DestinationStatus; label: string }[] = [
  { value: 'visited', label: 'Visited' },
  { value: 'planned', label: 'Planned' },
  { value: 'wishlist', label: 'Wishlist' },
]

const chipClass = (on: boolean) =>
  [
    'chrome flex items-center gap-1.5 rounded-full px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors',
    on ? 'font-medium text-text !shadow-[inset_0_0_0_1px_var(--color-text)]' : 'text-muted hover:text-text',
  ].join(' ')

export default function FilterChips({ filters, onChange }: { filters: MapFilters; onChange: (f: MapFilters) => void }) {
  const toggle = (s: DestinationStatus) => {
    const next = new Set(filters.statuses)
    if (next.has(s)) next.delete(s)
    else next.add(s)
    onChange({ ...filters, statuses: next })
  }
  const active = filters.statuses.size > 0 || filters.sacredOnly
  return (
    <div role="group" aria-label="Filter destinations" className="flex flex-wrap items-center gap-2">
      {statuses.map((s) => (
        <button key={s.value} type="button" aria-pressed={filters.statuses.has(s.value)} onClick={() => toggle(s.value)} className={chipClass(filters.statuses.has(s.value))}>
          <span aria-hidden className={`size-1.5 rounded-full ${statusDot[s.value]}`} />
          {s.label}
        </button>
      ))}
      <button type="button" aria-pressed={filters.sacredOnly} onClick={() => onChange({ ...filters, sacredOnly: !filters.sacredOnly })} className={chipClass(filters.sacredOnly)}>
        <span aria-hidden className="size-1.5 rotate-45 bg-sacred" />
        Sacred
      </button>
      {active && (
        <button type="button" onClick={() => onChange({ statuses: new Set(), sacredOnly: false })} className="rounded px-2 py-1 text-sm text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
          Clear
        </button>
      )}
    </div>
  )
}
