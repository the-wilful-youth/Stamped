import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { MapFilters, MapView } from '../../domain/types'
import { isTypingTarget } from '../../domain/command'
import { applyFilters } from '../../domain/filter'
import { defaultView } from '../../lib/geo'
import ConstellationMap from './ConstellationMap'
import DestinationList from './DestinationList'
import FilterChips from './FilterChips'
import PreviewPanel from './PreviewPanel'
import ViewToggle from './ViewToggle'
import MapLegend from './MapLegend'
import { segmentClass } from './labels'
import AddPlacePanel from './AddPlacePanel'
import PlaceSearch from './PlaceSearch'
import { useDestinations } from './queries'
import { reverseGeocode, type PlaceSuggestion } from '../../lib/geocode'
import { CAMERA } from '../../lib/geo'
import { useMapViewPref } from '../settings/queries'
import { usePhotos } from '../memories/queries'
import Lightbox from '../memories/Lightbox'
import Uploader from '../memories/Uploader'
import { useVisitMeta } from './visitMeta'
import YearScrubber from './YearScrubber'

export default function ConstellationPage() {
  const { data: all = [], isPending, isError } = useDestinations()
  // Session pick, then the saved preference, then follow the data (World if anything is abroad); places load after first render.
  const [pickedView, setPickedView] = useState<MapView | null>(null)
  const pref = useMapViewPref().data
  const view = pickedView ?? (pref === 'india' || pref === 'world' ? pref : defaultView(all))
  const [filters, setFilters] = useState<MapFilters>({ statuses: new Set(), sacredOnly: false })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showList, setShowList] = useState(false)
  const [pending, setPending] = useState<PlaceSuggestion | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return
      if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault()
        setShowList((v) => !v)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const visitMeta = useVisitMeta().data
  const visible = useMemo(() => applyFilters(all, filters, visitMeta?.meta), [all, filters, visitMeta])
  const tagNames = useMemo(() => visitMeta?.tags.map(([t]) => t) ?? [], [visitMeta])
  const setYear = useCallback((year: number | null) => setFilters((f) => ({ ...f, year })), [])

  // shortcut: photo rows (not images) load with the map even when the layer is off; gate the query if photo counts get large.
  const photoQuery = usePhotos()
  const [showPhotos, setShowPhotos] = useState(false)
  const [openPhoto, setOpenPhoto] = useState<string | null>(null)
  const [dropping, setDropping] = useState(false)
  const geoPhotos = useMemo(
    () => (photoQuery.data ?? []).flatMap((p) => (p.lat !== null && p.lon !== null ? [{ id: p.id, lat: p.lat, lon: p.lon }] : [])),
    [photoQuery.data],
  )
  const selected = all.find((d) => d.id === selectedId)
  // Closing a panel (✕ or Escape) zooms back out to the globe; saving or clicking the map doesn't.
  const [homeSignal, setHomeSignal] = useState(0)
  const close = useCallback(() => {
    setSelectedId(null)
    setHomeSignal((n) => n + 1)
  }, [])
  const cancelAdd = useCallback(() => {
    setPending(null)
    setHomeSignal((n) => n + 1)
  }, [])
  const pick = (p: PlaceSuggestion) => {
    setSelectedId(null)
    setPending(p)
  }
  const saved = (id: string) => {
    setPending(null)
    setSelectedId(id)
  }

  // Pin drop: for places search can't find (OpenStreetMap doesn't have them all).
  const [pinning, setPinning] = useState(false)
  const [pinStatus, setPinStatus] = useState<string | null>(null)
  const startPin = () => {
    setShowList(false)
    setSelectedId(null)
    setPending(null)
    setPinStatus(null)
    setPinning(true)
  }
  // Also used for pasted coordinates and Google Maps links, whose place name (when the link has one) replaces the lookup's.
  const pinAt = useCallback(({ lat, lon, name }: { lat: number; lon: number; name?: string | null }) => {
    setPinning(false)
    setPinStatus('Looking up this spot…')
    reverseGeocode(lat, lon).then(
      (p) => {
        if (!p) return setPinStatus("Couldn't identify a country at that spot. Try a point on land.")
        setPinStatus(null)
        setSelectedId(null)
        setPending(name ? { ...p, name } : p)
      },
      (e: unknown) => setPinStatus(`Couldn't look up that spot: ${e instanceof Error ? e.message : String(e)}`),
    )
  }, [])
  useEffect(() => {
    if (!pinning) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPinning(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [pinning])

  return (
    <div className="relative flex h-full flex-col">
      <h1 className="sr-only">My Constellation</h1>
      {showList ? (
        <div className="min-h-0 flex-1 overflow-auto">
          <DestinationList destinations={visible} selectedId={selectedId} onSelect={setSelectedId} />
        </div>
      ) : (
        <div className="absolute inset-0">
          <ConstellationMap
            destinations={visible}
            view={view}
            selectedId={selectedId}
            onSelect={setSelectedId}
            homeSignal={homeSignal}
            pending={pending}
            onPickPoint={pinning ? pinAt : undefined}
            photos={showPhotos ? geoPhotos : undefined}
            onOpenPhoto={setOpenPhoto}
          />
          <MapLegend photos={showPhotos} />
        </div>
      )}

      {/* In list mode the controls sit in flow above the list, so scrolled rows don't slide under them. */}
      <div className={`pointer-events-none z-10 flex flex-col gap-2 ${showList ? 'order-first p-3 md:p-5' : 'absolute left-3 top-3 max-w-[calc(100%-1.5rem)] md:left-5 md:top-5'}`}>
        <div className="pointer-events-auto flex flex-wrap gap-2">
          {!showList && <ViewToggle value={view} onChange={setPickedView} />}
          <div className="chrome flex rounded-lg p-1">
            <button type="button" aria-pressed={showList} onClick={() => setShowList(!showList)} className={segmentClass(showList)}>
              List
            </button>
            <button type="button" aria-pressed={pinning} onClick={() => (pinning ? setPinning(false) : startPin())} className={segmentClass(pinning)}>
              Drop pin
            </button>
          </div>
        </div>
        <div className="pointer-events-auto">
          <PlaceSearch
            inputRef={searchRef}
            onPick={pick}
            near={CAMERA[view].center}
            onDropPin={startPin}
            onPickPoint={(pt) => {
              setShowList(false)
              pinAt(pt)
            }}
          />
        </div>
        <div className="pointer-events-auto">
          <FilterChips filters={filters} onChange={setFilters} tags={tagNames} />
        </div>
        <div className="pointer-events-auto flex flex-wrap items-start gap-2">
          {!showList && (
            <button
              type="button"
              aria-pressed={showPhotos}
              onClick={() => setShowPhotos(!showPhotos)}
              className={`chrome flex items-center gap-1.5 rounded-full px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors ${showPhotos ? 'font-medium text-text !shadow-[inset_0_0_0_1px_var(--color-text)]' : 'text-muted hover:text-text'}`}
            >
              <span aria-hidden className="size-2 rounded-[2px] bg-muted shadow-[0_0_0_1px_var(--color-text)]" />
              Photos
            </button>
          )}
          <button
            type="button"
            aria-expanded={dropping}
            onClick={() => setDropping(!dropping)}
            className={`chrome rounded-full px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors ${dropping ? 'font-medium text-text' : 'text-muted hover:text-text'}`}
          >
            Drop photos
          </button>
          {visitMeta?.minYear != null && <YearScrubber min={visitMeta.minYear} value={filters.year ?? null} onChange={setYear} />}
        </div>
        {dropping && (
          <div className="chrome pointer-events-auto max-h-[60vh] w-96 max-w-full overflow-auto rounded-xl p-3">
            <p className="mb-2 text-xs text-muted">
              Photos are linked to the visit they match by location and date; the rest wait in your{' '}
              <Link to="/memories#inbox" className="underline underline-offset-2 hover:text-text">Inbox</Link>.
            </p>
            <Uploader />
          </div>
        )}
        {showPhotos && !showList && photoQuery.isError && (
          <p role="alert" className="chrome pointer-events-auto w-80 max-w-full rounded-lg px-3 py-2 text-sm text-wishlist">Couldn't load your photos. Try reloading.</p>
        )}
        {showPhotos && !showList && photoQuery.isSuccess && geoPhotos.length === 0 && (
          <p role="status" className="chrome pointer-events-auto w-80 max-w-full rounded-lg px-3 py-2 text-sm text-muted">None of your photos have a location. Photos with GPS data show here as squares.</p>
        )}
        {pinning && (
          <p role="status" className="chrome pointer-events-auto flex w-80 max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2 text-sm text-text">
            Click the map where the place is, or move the map and use Pin the centre.
            <button type="button" onClick={() => setPinning(false)} className="rounded text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
              Cancel
            </button>
          </p>
        )}
        {pinStatus && (
          <p role="status" className="chrome pointer-events-auto w-80 max-w-full rounded-lg px-3 py-2 text-sm text-muted">{pinStatus}</p>
        )}
        {isError && <p role="alert" className="chrome pointer-events-auto rounded-lg px-3 py-2 text-sm text-wishlist">Couldn't load your places. Try reloading.</p>}
        {!isPending && !isError && all.length === 0 && !pending && (
          <div className="chrome panel-in pointer-events-auto w-80 max-w-full rounded-xl p-4">
            <p className="font-display text-lg text-text">Start your atlas</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Search a place above, drop a pin on the map, or browse curated Hot Lists to stamp your first spot.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                to="/hot-lists?tab=hot-lists"
                className="rounded-lg bg-elevated px-3 py-1.5 text-xs font-medium text-text shadow-[inset_0_1px_0_#ffffff12,inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.1] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors"
              >
                Explore Hot Lists
              </Link>
              <button
                type="button"
                onClick={startPin}
                className="rounded-lg px-3 py-1.5 text-xs text-muted shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors"
              >
                Drop pin
              </button>
            </div>
          </div>
        )}
        <p className="sr-only" aria-live="polite">{visible.length} of {all.length} destinations shown</p>
      </div>

      {openPhoto && <Lightbox ids={geoPhotos.map((p) => p.id)} startId={openPhoto} onClose={() => setOpenPhoto(null)} />}

      {pending ? (
        <AddPlacePanel key={`${pending.osmRef ?? ""}@${pending.lat},${pending.lon}`} place={pending} onClose={cancelAdd} onSaved={saved} />
      ) : (
        selected && <PreviewPanel key={selected.id} destination={selected} onClose={close} />
      )}
    </div>
  )
}
