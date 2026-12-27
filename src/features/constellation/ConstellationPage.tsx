import { useCallback, useMemo, useState } from 'react'
import type { MapFilters, MapView } from '../../domain/types'
import { applyFilters } from '../../domain/filter'
import { defaultView } from '../../lib/geo'
import ConstellationMap from './ConstellationMap'
import DestinationList from './DestinationList'
import FilterChips from './FilterChips'
import PreviewPanel from './PreviewPanel'
import ViewToggle from './ViewToggle'
import { segmentClass } from './labels'
import AddPlacePanel from './AddPlacePanel'
import PlaceSearch from './PlaceSearch'
import { useDestinations } from './queries'
import type { PlaceSuggestion } from '../../lib/geocode'
import { useMapViewPref } from '../settings/queries'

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

  const visible = useMemo(() => applyFilters(all, filters), [all, filters])
  const selected = all.find((d) => d.id === selectedId)
  const close = useCallback(() => setSelectedId(null), [])
  const cancelAdd = useCallback(() => setPending(null), [])
  const pick = (p: PlaceSuggestion) => {
    setSelectedId(null)
    setPending(p)
  }
  const saved = (id: string) => {
    setPending(null)
    setSelectedId(id)
  }

  return (
    <div className="relative flex h-full flex-col">
      <h1 className="sr-only">My Constellation</h1>
      {showList ? (
        <div className="min-h-0 flex-1 overflow-auto">
          <DestinationList destinations={visible} selectedId={selectedId} onSelect={setSelectedId} />
        </div>
      ) : (
        <div className="absolute inset-0">
          <ConstellationMap destinations={visible} view={view} selectedId={selectedId} onSelect={setSelectedId} pending={pending} />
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
          </div>
        </div>
        <div className="pointer-events-auto">
          <PlaceSearch onPick={pick} />
        </div>
        <div className="pointer-events-auto">
          <FilterChips filters={filters} onChange={setFilters} />
        </div>
        {isError && <p role="alert" className="chrome pointer-events-auto rounded-lg px-3 py-2 text-sm text-wishlist">Couldn't load your places. Try reloading.</p>}
        {!isPending && !isError && all.length === 0 && !pending && (
          <p className="chrome w-80 max-w-full rounded-lg px-3 py-2 text-sm text-muted">Search for a place you've been to start your map.</p>
        )}
        <p className="sr-only" aria-live="polite">{visible.length} of {all.length} destinations shown</p>
      </div>

      {pending ? (
        <AddPlacePanel place={pending} onClose={cancelAdd} onSaved={saved} />
      ) : (
        selected && <PreviewPanel key={selected.id} destination={selected} onClose={close} />
      )}
    </div>
  )
}
