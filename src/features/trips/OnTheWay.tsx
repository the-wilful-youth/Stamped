import { useMemo } from 'react'
import { onTheWay, SAME_PLACE_KM } from '../../domain/ontheway'
import { distanceKm } from '../../domain/progress'
import { useDestinations } from '../constellation/queries'
import { useCatalogPlaces } from '../hotlists/queries'
import { useAddCatalogStop, useAddStop, type Stop } from './queries'
import { quietBtn } from './ui'

const SHOWN = 10

interface Candidate {
  id: string
  name: string
  region: string | null
  lat: number
  lon: number
  lists: string[] // Hot Lists the site is on
  wishlist: boolean
  destinationId: string | null // set: one of the user's places; else a catalogue site
}

/** Hot List sites and wishlist places near the route, in route order; each added only on a click, as the last stop. */
export default function OnTheWay({ tripId, stops }: { tripId: string; stops: Stop[] }) {
  const catalog = useCatalogPlaces()
  const destinations = useDestinations()
  const addStop = useAddStop(tripId)
  const addCatalog = useAddCatalogStop(tripId)

  const suggestions = useMemo(() => {
    const mine = destinations.data ?? []
    const candidates: Candidate[] = mine
      .filter((d) => d.status === 'wishlist')
      .map((d) => ({ ...d, lists: [], wishlist: true, destinationId: d.id }))
    for (const p of catalog.data ?? []) {
      // A site the user already has (linked or not) is suggested as their own place, once, so adding it never makes a duplicate pin.
      const own = mine.find((d) => distanceKm(d, p) < SAME_PLACE_KM)
      if (!own) candidates.push({ ...p, wishlist: false, destinationId: null })
      else {
        const c = candidates.find((x) => x.id === own.id)
        if (c) c.lists.push(...p.lists)
        else candidates.push({ ...own, lists: [...p.lists], wishlist: false, destinationId: own.id })
      }
    }
    return onTheWay(stops.map((s) => s.place), candidates)
  }, [catalog.data, destinations.data, stops])

  if (catalog.isPending || destinations.isPending) return <p className="mt-3 text-sm text-muted">Loading…</p>
  if (catalog.isError || destinations.isError) return <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't load suggestions.</p>

  const busy = addStop.isPending || addCatalog.isPending
  const failed = addStop.error ?? addCatalog.error
  const nextPosition = Math.max(...stops.map((s) => s.position)) + 1

  return (
    <>
      <p className="mt-1 text-xs text-muted">Hot List sites and wishlist places within 25 km (straight-line) of the route. Added places go to the end; reorder them above.</p>
      {suggestions.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Nothing on the way.</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {suggestions.slice(0, SHOWN).map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-elevated px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--color-line)]">
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg leading-tight break-words">{s.name}</p>
                <p className="text-xs text-muted">
                  {[s.wishlist && 'On your wishlist', s.lists.length > 0 && `Hot List: ${s.lists.join(', ')}`].filter(Boolean).join(' · ')}
                  {' · '}≈ <span className="tabular-nums">{Math.max(1, Math.round(s.km))} km</span> off the route, between stops {s.leg + 1} and {s.leg + 2}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => (s.destinationId ? addStop.mutate({ destinationId: s.destinationId, position: nextPosition }) : addCatalog.mutate(s.id))}
                aria-label={`Add ${s.name} to this journey`}
                className={quietBtn}
              >
                Add to trip
              </button>
            </li>
          ))}
        </ul>
      )}
      {suggestions.length > SHOWN && <p className="mt-2 text-xs text-muted">Showing the first {SHOWN} of <span className="tabular-nums">{suggestions.length}</span> along the route.</p>}
      {failed && <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't add: {failed.message}</p>}
    </>
  )
}
