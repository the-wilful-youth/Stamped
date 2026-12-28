import { useEffect, useMemo, useState, type KeyboardEvent, type RefObject } from 'react'
import { useQuery } from '@tanstack/react-query'
import { geocode, mergeSuggestions, searchCatalogPlaces, type PlaceSuggestion, type SearchableCatalogPlace } from '../../lib/geocode'
import { CAMERA } from '../../lib/geo'
import { useCatalogLists } from '../hotlists/queries'

const MIN_CHARS = 3

/** Combobox: type a place name, pick a suggestion with mouse or arrow keys + Enter. */
interface Props {
  onPick: (p: PlaceSuggestion) => void
  near?: [number, number] // [lon, lat] to rank results around; defaults to India
  onDropPin?: () => void // shows "Can't find it? Drop a pin" under the results
  inputRef?: RefObject<HTMLInputElement | null>
  label?: string // accessible name; the placeholder adds an ellipsis
}

export default function PlaceSearch({ onPick, near = CAMERA.india.center, onDropPin, inputRef, label = 'Search a place to add' }: Props) {
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const catalog = useCatalogLists()

  const searchableCatalog = useMemo<SearchableCatalogPlace[]>(() => {
    const out: SearchableCatalogPlace[] = []
    for (const list of catalog.data ?? []) {
      for (const p of list.places) {
        out.push({
          id: p.id,
          name: p.name,
          alternateNames: p.alternateNames,
          region: p.region,
          countryCode: p.countryCode,
          lat: p.lat,
          lon: p.lon,
          listName: list.name,
          listSlug: list.slug,
          sacred: list.kind === 'sacred',
        })
      }
    }
    return out
  }, [catalog.data])

  // Instant local matches across all curated Hot Lists (including alternate names).
  const localHits = useMemo(() => searchCatalogPlaces(text, searchableCatalog, 5), [text, searchableCatalog])

  // 300 ms debounce keeps us inside Photon/Nominatim fair-use limits.
  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 300)
    return () => clearTimeout(t)
  }, [text])

  const enabled = query.length >= MIN_CHARS
  const { data = [], isFetching, isError } = useQuery({
    queryKey: ['geocode', query, near],
    queryFn: ({ signal }) => geocode(query, signal, near),
    enabled,
    staleTime: Infinity,
  })
  const results = useMemo(
    () => mergeSuggestions(localHits, enabled ? data : [], 10),
    [localHits, enabled, data],
  )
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

  // OpenStreetMap doesn't know every place (e.g. Devalsari, Uttarakhand), so offer a pin whenever results show.
  const dropPin = onDropPin && (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()} // keep the list open until the click lands
      onClick={() => {
        setOpen(false)
        onDropPin()
      }}
      className="block w-full border-t border-line px-4 py-2.5 text-left text-xs text-muted outline-none hover:bg-white/[0.04] hover:text-text focus-visible:ring-2 focus-visible:ring-visited"
    >
      Can't find it? <span className="text-text underline underline-offset-2">Drop a pin on the map</span>
    </button>
  )

  return (
    <div className="relative w-80 max-w-full">
      <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-3 z-10 size-4 fill-none stroke-muted stroke-[1.5]">
        <circle cx="7" cy="7" r="4.75" />
        <path d="m10.5 10.5 3 3" strokeLinecap="round" />
      </svg>
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls="place-results"
        aria-activedescendant={showList && active >= 0 ? `place-${active}` : undefined}
        placeholder={`${label}…`}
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
        <div className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-lg bg-elevated shadow-[inset_0_0_0_1px_var(--color-line),0_16px_40px_-12px_#000]">
        <ul id="place-results" role="listbox" aria-label="Places" className="max-h-80 overflow-auto p-1">
          {results.map((p, i) => (
            <li
              key={p.osmRef ?? i}
              id={`place-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} // keep focus so blur doesn't close before click
              onClick={() => pick(p)}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer rounded-md px-3 py-2 text-sm ${i === active ? 'bg-white/[0.06]' : ''}`}
            >
              <span className="flex items-center gap-2 text-text">
                {p.catalogSlug && (
                  <span
                    aria-hidden
                    className={`size-1.5 shrink-0 ${p.sacred ? 'rotate-45 bg-sacred' : 'rounded-full bg-visited'}`}
                  />
                )}
                <span className="min-w-0 truncate">{p.name}</span>
              </span>
              {p.context && <span className={`block text-xs text-muted ${p.catalogSlug ? 'pl-3.5' : ''}`}>{p.context}</span>}
            </li>
          ))}
        </ul>
        {dropPin}
        </div>
      )}
      <p aria-live="polite" className={status ? 'chrome mt-1.5 rounded-lg px-3 py-1.5 text-xs text-muted' : 'sr-only'}>
        {status}
      </p>
      {!showList && status && !isFetching && dropPin}
    </div>
  )
}
