import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { filterCommands, type CommandItem } from '../domain/command'
import { useDestinations } from '../features/constellation/queries'
import { useHotLists } from '../features/hotlists/queries'
import { useTrips } from '../features/trips/queries'

const PAGE_ITEMS: CommandItem[] = [
  { id: 'page-map', group: 'Pages', label: 'My Constellation', subtitle: 'Map view', to: '/', keywords: 'home atlas' },
  { id: 'page-wishlist', group: 'Pages', label: 'To Visit', subtitle: 'Wishlist', to: '/to-visit', keywords: 'saved' },
  { id: 'page-journeys', group: 'Pages', label: 'Journeys', subtitle: 'Trips & timeline', to: '/journeys', keywords: 'trips routes' },
  { id: 'page-memories', group: 'Pages', label: 'Memories', subtitle: 'Photos & notes', to: '/memories', keywords: 'photos gallery' },
  { id: 'page-hot-lists', group: 'Pages', label: 'My Lists', subtitle: 'Custom & Hot Lists', to: '/hot-lists', keywords: 'hot lists recommendations sacred india' },
  { id: 'page-stats', group: 'Pages', label: 'Statistics', subtitle: 'Counts & export', to: '/stats', keywords: 'backup zip csv' },
  { id: 'page-settings', group: 'Pages', label: 'Settings', subtitle: 'Account & preferences', to: '/settings', keywords: 'privacy sign out' },
]

export default function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return <PaletteDialog onClose={onClose} />
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const places = useDestinations()
  const trips = useTrips()
  const hotLists = useHotLists()

  const allItems = useMemo<CommandItem[]>(() => {
    const placeItems: CommandItem[] = (places.data ?? []).map((p) => ({
      id: `place-${p.id}`,
      group: 'Places',
      label: p.name,
      subtitle: [p.region, p.countryCode].filter(Boolean).join(', '),
      to: `/places/${p.id}`,
      keywords: p.sacred ? `sacred ${p.status}` : p.status,
    }))
    const tripItems: CommandItem[] = (trips.data ?? []).map((t) => ({
      id: `trip-${t.id}`,
      group: 'Journeys',
      label: t.name,
      subtitle: `${t.stopCount} ${t.stopCount === 1 ? 'stop' : 'stops'}`,
      to: `/journeys/${t.id}`,
      keywords: t.status,
    }))
    const listItems: CommandItem[] = (hotLists.data ?? []).map((l) => ({
      id: `list-${l.id}`,
      group: 'Hot Lists',
      label: l.name,
      subtitle: `${l.placeIds.length} sites`,
      to: `/hot-lists/${l.slug}`,
      keywords: 'sacred pilgrimage',
    }))
    return [...PAGE_ITEMS, ...placeItems, ...tripItems, ...listItems]
  }, [places.data, trips.data, hotLists.data])

  const results = useMemo(() => filterCommands(allItems, query), [allItems, query])
  const clampedActive = results.length === 0 ? -1 : Math.min(active, results.length - 1)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const go = (item: CommandItem) => {
    onClose()
    void navigate(item.to)
  }

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (results.length > 0) setActive((i) => (i + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (results.length > 0) setActive((i) => (i - 1 + results.length) % results.length)
    } else if (e.key === 'Enter' && clampedActive >= 0) {
      e.preventDefault()
      go(results[clampedActive])
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-start justify-center bg-bg/70 px-4 pt-[12vh] backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick jump"
        className="panel-in w-full max-w-lg overflow-hidden rounded-2xl bg-surface shadow-[inset_0_0_0_1px_var(--color-line),0_24px_80px_-16px_#000]"
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 fill-none stroke-muted stroke-[1.5]">
            <circle cx="7" cy="7" r="4.75" />
            <path d="m10.5 10.5 3 3" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-label="Jump to a page, place, journey, or list"
            aria-expanded={results.length > 0}
            aria-controls="cmd-results"
            aria-activedescendant={clampedActive >= 0 ? `cmd-${results[clampedActive].id}` : undefined}
            placeholder="Jump to a place, journey, list, or page…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onInputKey}
            className="w-full bg-transparent text-sm text-text placeholder:text-muted outline-none [&::-webkit-search-cancel-button]:invert"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump"
            className="shrink-0 rounded bg-elevated px-1.5 py-0.5 text-xs text-muted shadow-[inset_0_0_0_1px_var(--color-line)] hover:text-text"
          >
            Esc
          </button>
        </div>

        <ul id="cmd-results" role="listbox" aria-label="Results" className="max-h-80 overflow-auto p-2">
          {results.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-muted">No matching pages, places, or lists.</li>
          ) : (
            results.map((item, idx) => {
              const showGroup = idx === 0 || results[idx - 1].group !== item.group
              const selected = idx === clampedActive
              return (
                <li key={item.id} role="presentation">
                  {showGroup && (
                    <p className="px-3 pb-1 pt-2.5 text-xs font-medium text-muted first:pt-1">{item.group}</p>
                  )}
                  <button
                    id={`cmd-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActive(idx)}
                    onClick={() => go(item)}
                    className={`flex w-full items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm outline-none motion-safe:transition-colors ${
                      selected ? 'bg-elevated text-text shadow-[inset_0_0_0_1px_var(--color-line)]' : 'text-text/90 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="min-w-0 truncate">{item.label}</span>
                    {item.subtitle && <span className="shrink-0 text-xs text-muted">{item.subtitle}</span>}
                  </button>
                </li>
              )
            })
          )}
        </ul>
      </div>
    </div>
  )
}
