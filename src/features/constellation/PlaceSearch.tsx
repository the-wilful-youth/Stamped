import { useEffect, useState, type KeyboardEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { geocode, type PlaceSuggestion } from '../../lib/geocode'

const MIN_CHARS = 3

/** Combobox: type a place name, pick a suggestion with mouse or arrow keys + Enter. */
export default function PlaceSearch({ onPick }: { onPick: (p: PlaceSuggestion) => void }) {
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)

  // 300 ms debounce keeps us inside Photon's fair-use limits.
  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 300)
    return () => clearTimeout(t)
  }, [text])

  const enabled = query.length >= MIN_CHARS
  const { data = [], isFetching, isError } = useQuery({
    queryKey: ['geocode', query],
    queryFn: ({ signal }) => geocode(query, signal),
    enabled,
    staleTime: Infinity,
  })
  const results = enabled ? data : []
  const showList = open && results.length > 0

  const pick = (p: PlaceSuggestion) => {
    onPick(p)
    setText('')
    setOpen(false)
    setActive(-1)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((i) => Math.max(0, Math.min(results.length - 1, i + step)))
    } else if (e.key === 'Enter' && showList) {
      e.preventDefault()
      pick(results[Math.max(active, 0)])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const status = !open || !enabled ? '' : isError ? "Search isn't working right now." : isFetching && !results.length ? 'Searching…' : !results.length ? 'No places found. Try another spelling or a nearby landmark.' : ''

  return (
    <div className="relative w-80 max-w-full">
      <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-3 size-4 fill-none stroke-muted stroke-[1.5]">
        <circle cx="7" cy="7" r="4.75" />
        <path d="m10.5 10.5 3 3" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        role="combobox"
        aria-label="Search for a place to add"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls="place-results"
        aria-activedescendant={showList && active >= 0 ? `place-${active}` : undefined}
        placeholder="Search a place to add…"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="chrome w-full rounded-lg py-2.5 pl-9 pr-3 text-sm text-text placeholder:text-muted outline-none focus-visible:ring-2 focus-visible:ring-visited [&::-webkit-search-cancel-button]:invert"
      />
      {showList && (
        <ul id="place-results" role="listbox" aria-label="Places" className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-80 overflow-auto rounded-lg bg-elevated p-1 shadow-[inset_0_0_0_1px_var(--color-line),0_16px_40px_-12px_#000]">
          {results.map((p, i) => (
            <li
              key={p.osmRef}
              id={`place-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} // keep focus so blur doesn't close before click
              onClick={() => pick(p)}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer rounded-md px-3 py-2 text-sm ${i === active ? 'bg-white/[0.06]' : ''}`}
            >
              <span className="block text-text">{p.name}</span>
              {p.context && <span className="block text-xs text-muted">{p.context}</span>}
            </li>
          ))}
        </ul>
      )}
      <p aria-live="polite" className={status ? 'chrome mt-1.5 rounded-lg px-3 py-1.5 text-xs text-muted' : 'sr-only'}>
        {status}
      </p>
    </div>
  )
}
