import { useState } from 'react'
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

/** tags: every tag on your visits, most used first; the Tags control is hidden when there are none. */
export default function FilterChips({ filters, onChange, tags = [] }: { filters: MapFilters; onChange: (f: MapFilters) => void; tags?: string[] }) {
  const [tagsOpen, setTagsOpen] = useState(false)
  const picked = filters.tags ?? new Set<string>()
  const toggleTag = (t: string) => {
    const next = new Set(picked)
    if (next.has(t)) next.delete(t)
    else next.add(t)
    onChange({ ...filters, tags: next })
  }
  const toggle = (s: DestinationStatus) => {
    const next = new Set(filters.statuses)
    if (next.has(s)) next.delete(s)
    else next.add(s)
    onChange({ ...filters, statuses: next })
  }
  const active = filters.statuses.size > 0 || filters.sacredOnly || picked.size > 0
  return (
    <div className="flex flex-col gap-2">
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
        {tags.length > 0 && (
          <button type="button" aria-expanded={tagsOpen} aria-controls="tag-filter" onClick={() => setTagsOpen(!tagsOpen)} className={chipClass(picked.size > 0)}>
            <span aria-hidden className="text-xs leading-none">#</span>
            Tags{picked.size > 0 && <span className="tabular-nums"> · {picked.size}</span>}
          </button>
        )}
        {active && (
          <button type="button" onClick={() => onChange({ ...filters, statuses: new Set(), sacredOnly: false, tags: new Set() })} className="rounded px-2 py-1 text-sm text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
            Clear
          </button>
        )}
      </div>
      {tagsOpen && tags.length > 0 && (
        <div id="tag-filter" role="group" aria-label="Filter by visit tag" className="chrome w-80 max-w-full rounded-lg p-3">
          <p className="text-xs text-muted">Places with a visit tagged with any of these.</p>
          <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-auto">
            {tags.map((t) => (
              <button key={t} type="button" aria-pressed={picked.has(t)} onClick={() => toggleTag(t)} className={chipClass(picked.has(t))}>
                {t}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
