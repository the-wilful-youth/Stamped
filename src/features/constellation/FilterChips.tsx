import type { DestinationStatus, MapFilters } from '../../domain/types'

const statuses: { value: DestinationStatus; label: string }[] = [
  { value: 'visited', label: 'Visited' },
  { value: 'planned', label: 'Planned' },
  { value: 'wishlist', label: 'Wishlist' },
]

const chipClass = (on: boolean) =>
  [
    'rounded-full px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors',
    on ? 'bg-elevated font-semibold text-text ring-1 ring-text/40' : 'bg-surface/90 text-muted hover:text-text',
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
          {s.label}
        </button>
      ))}
      <button type="button" aria-pressed={filters.sacredOnly} onClick={() => onChange({ ...filters, sacredOnly: !filters.sacredOnly })} className={chipClass(filters.sacredOnly)}>
        Sacred
      </button>
      {active && (
        <button type="button" onClick={() => onChange({ statuses: new Set(), sacredOnly: false })} className="rounded px-2 py-1 text-sm text-muted underline outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
          Clear
        </button>
      )}
    </div>
  )
}
