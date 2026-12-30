import { useEffect, useMemo, useState, type KeyboardEvent, type RefObject } from 'react'
import { useQuery } from '@tanstack/react-query'
import { geocode, mergeSuggestions, searchCatalogPlaces, type PlaceSuggestion, type SearchableCatalogPlace } from '../../lib/geocode'
import { CAMERA } from '../../lib/geo'
import { parseLocationInput, searchQueryOf, type LocationInput, type PastedPoint } from '../../lib/mapsLink'
import { recoverShort } from '../../lib/plusCode'
import { useCatalogLists } from '../hotlists/queries'

const MIN_CHARS = 3
const NO_LOCATION = "That Google Maps link has no location in it. In Google Maps, press and hold the spot, copy the coordinates shown, and paste them here."
const MODES = [
  { id: 'name', label: 'Name' },
  { id: 'link', label: 'Link' },
  { id: 'coords', label: 'Coordinates' },
] as const
type Mode = (typeof MODES)[number]['id']
const PLACEHOLDER: Record<Exclude<Mode, 'name'>, string> = {
  link: 'Paste a Google Maps link…',
  coords: 'Coordinates or Plus Code, e.g. 30.5447, 78.1922…',
}
const WRONG_INPUT: Record<Exclude<Mode, 'name'>, string> = {
  link: 'Paste a Google Maps link, like maps.app.goo.gl/… or google.com/maps/…',
  coords: 'Enter coordinates like 30.5447, 78.1922 (or 30°32\'41"N 78°11\'32"E), or a Plus Code like 8J2XP3P8+3Q.',
}
const NEED_TOWN = 'Add the town after the code, as Google Maps shows it (for example "P3P8+3Q Kedarnath"), or paste the full code.'

/** Combobox: type a place name, pick a suggestion with mouse or arrow keys + Enter. */
interface Props {
  onPick: (p: PlaceSuggestion) => void
  near?: [number, number] // [lon, lat] to rank results around; defaults to India
  onDropPin?: () => void // shows "Can't find it? Drop a pin" under the results
  onPickPoint?: (p: PastedPoint) => void // pasted coordinates, a Plus Code or a Google Maps link; without it they're searched as text
  inputRef?: RefObject<HTMLInputElement | null>
  label?: string // accessible name; the placeholder adds an ellipsis
}

export default function PlaceSearch({ onPick, near = CAMERA.india.center, onDropPin, onPickPoint, inputRef, label = 'Search a place to add' }: Props) {
  const [text, setText] = useState('')
  const [mode, setMode] = useState<Mode>('name')
  const [linkStatus, setLinkStatus] = useState<string | null>(null)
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

  // Coordinates or a Google Maps link: offered as one location, and never sent to the place search.
  // Name mode still recognises a pasted link or coordinates; the other modes accept only their own kind.
  const pasted = useMemo(() => {
    const p = onPickPoint ? parseLocationInput(text) : null
    if (!p || mode === 'name') return p
    const isLink = text.includes('/')
    return (mode === 'link') === isLink ? p : null
  }, [text, onPickPoint, mode])
  const wrongInput = mode !== 'name' && !pasted && text.trim() !== '' ? WRONG_INPUT[mode] : null

  // Instant local matches across all curated Hot Lists (including alternate names).
  const localHits = useMemo(() => (pasted || mode !== 'name' ? [] : searchCatalogPlaces(text, searchableCatalog, 5)), [text, searchableCatalog, pasted, mode])

  // 300 ms debounce keeps us inside Photon/Nominatim fair-use limits.
  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 300)
    return () => clearTimeout(t)
  }, [text])

  const enabled = mode === 'name' && query.length >= MIN_CHARS && !pasted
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

  const choosePasted = async () => {
    if (!onPickPoint || !pasted || pasted.kind === 'no-location') return
    let p: LocationInput = pasted
    if (p.kind === 'short-link') {
      setLinkStatus('Opening the link…')
      try {
        const res = await fetch(`/api/maps-link?url=${encodeURIComponent(p.url)}`)
        if (!res.ok) return setLinkStatus("Couldn't open that short link. Open it in your browser and paste the full address from the address bar, or paste the coordinates instead.")
        const body = (await res.json()) as { url?: string }
        const query = body.url && searchQueryOf(body.url)
        if (query) {
          // share.google lands on a Google search for the place's name: run that through our search and let the user pick.
          setLinkStatus(null)
          setText(query) // coordinates in q show up as a pasted point
          setOpen(true)
          return
        }
        p = (body.url && parseLocationInput(body.url)) || { kind: 'no-location' }
      } catch {
        return setLinkStatus("Couldn't open that link. Check your connection, or paste the coordinates instead.")
      }
    }
    if (p.kind === 'plus-short') {
      // A short Plus Code only makes sense near its town: find the town, then the nearest place with that code.
      if (!p.locality) return setLinkStatus(NEED_TOWN)
      setLinkStatus(`Finding ${p.locality}…`)
      try {
        const [town] = await geocode(p.locality, undefined, near)
        if (!town) return setLinkStatus(`Couldn't find "${p.locality}". Try the town's name as Google Maps shows it, or paste the full code.`)
        p = { kind: 'point', point: { ...recoverShort(p.code, town.lat, town.lon), name: null } }
      } catch {
        return setLinkStatus("Couldn't look up the town. Check your connection, or paste the full code.")
      }
    }
    if (p.kind !== 'point') return setLinkStatus(NO_LOCATION)
    setLinkStatus(null)
    setText('')
    setOpen(false)
    onPickPoint(p.point)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && pasted) {
      e.preventDefault()
      void choosePasted()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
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

  const status = linkStatus ?? wrongInput ?? (pasted?.kind === 'no-location' ? NO_LOCATION : pasted?.kind === 'plus-short' && !pasted.locality ? NEED_TOWN : !open || !enabled ? '' : isError ? "Search isn't working right now." : isFetching && !results.length ? 'Searching…' : !results.length ? 'No places found. Try another spelling, a nearby landmark, or paste coordinates, a Plus Code or a Google Maps link.' : '')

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
      {onPickPoint && (
        <div role="group" aria-label="Find a place by" className="chrome mb-1.5 flex rounded-lg p-0.5 text-xs">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => {
                setMode(m.id)
                setText('')
                setLinkStatus(null)
                inputRef?.current?.focus()
              }}
              className={`flex-1 rounded-md px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-visited ${mode === m.id ? 'bg-white/[0.08] text-text' : 'text-muted hover:text-text'}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
      <div className="relative">
      <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-3 z-10 size-4 fill-none stroke-muted stroke-[1.5]">
        <circle cx="7" cy="7" r="4.75" />
        <path d="m10.5 10.5 3 3" strokeLinecap="round" />
      </svg>
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label={mode === 'name' ? label : mode === 'link' ? 'Google Maps link' : 'Coordinates or Plus Code'}
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls="place-results"
        aria-activedescendant={showList && active >= 0 ? `place-${active}` : undefined}
        placeholder={mode === 'name' ? `${label}…` : PLACEHOLDER[mode]}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setLinkStatus(null)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="chrome w-full rounded-lg py-2.5 pl-9 pr-3 text-sm text-text placeholder:text-muted outline-none focus-visible:ring-2 focus-visible:ring-visited [&::-webkit-search-cancel-button]:invert"
      />
      </div>
      {open && pasted && pasted.kind !== 'no-location' && !(pasted.kind === 'plus-short' && !pasted.locality) && (
        <div className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-lg bg-elevated p-1 shadow-[inset_0_0_0_1px_var(--color-line),0_16px_40px_-12px_#000]">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()} // keep focus so blur doesn't close before click
            onClick={() => void choosePasted()}
            className="block w-full rounded-md bg-white/[0.06] px-3 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited"
          >
            <span className="block text-text">
              {pasted.kind === 'short-link' ? 'Use this Google Maps link' : pasted.kind === 'plus-short' ? `Use Plus Code ${pasted.code}` : pasted.point.name ? `Use “${pasted.point.name}”` : 'Use this location'}
            </span>
            <span className="block text-xs text-muted tabular-nums">
              {pasted.kind === 'short-link' ? pasted.url : pasted.kind === 'plus-short' ? `near ${pasted.locality}` : `${pasted.point.lat.toFixed(5)}, ${pasted.point.lon.toFixed(5)}`}
            </span>
          </button>
        </div>
      )}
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
