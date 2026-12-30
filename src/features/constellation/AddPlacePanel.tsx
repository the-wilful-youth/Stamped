import { useEffect, useRef, useState } from 'react'
import type { PlaceSuggestion } from '../../lib/geocode'
import { useAddPlace } from './queries'
import { useCatalogPlaces } from '../hotlists/queries'
import { nearestWithin } from '../../domain/progress'

const HOT_LIST_KM = 1 // close enough to be that site; small so a nearby but different temple isn't counted

export default function AddPlacePanel({ place, onClose, onSaved }: { place: PlaceSuggestion; onClose: () => void; onSaved: (id: string) => void }) {
  const ref = useRef<HTMLElement>(null)
  const add = useAddPlace()
  const [date, setDate] = useState('')
  const isPin = place.osmRef === null
  const [name, setName] = useState(place.name) // a pin's name is only Photon's nearest feature, so it's editable
  const catalog = useCatalogPlaces().data ?? []
  const site = (place.catalogPlaceId ? catalog.find((c) => c.id === place.catalogPlaceId) : null) ?? nearestWithin(place, catalog, HOT_LIST_KM)
  const [countIt, setCountIt] = useState(true)
  const [today] = useState(() => new Date().toLocaleDateString('en-CA')) // YYYY-MM-DD in local time

  useEffect(() => ref.current?.focus(), [place.osmRef, place.lat, place.lon])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const save = (status: 'visited' | 'wishlist') =>
    add.mutate({ place: { ...place, name: name.trim(), catalogPlaceId: countIt && site ? site.id : undefined }, status, date: status === 'visited' && date ? date : null }, { onSuccess: onSaved })

  const btn = 'rounded-lg px-3.5 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60'
  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-labelledby="add-title"
      className="panel-in absolute inset-x-0 bottom-0 z-20 max-h-[75%] overflow-auto rounded-t-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line),0_-12px_40px_-12px_#000] outline-none focus-visible:ring-2 focus-visible:ring-visited md:inset-x-auto md:bottom-auto md:right-5 md:top-5 md:max-h-[calc(100%-2.5rem)] md:w-[22rem] md:rounded-2xl md:shadow-[inset_0_0_0_1px_var(--color-line),0_24px_60px_-16px_#000]"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="add-title" className="font-display text-2xl leading-tight">{isPin ? 'New pin' : place.name}</h2>
        <button type="button" onClick={onClose} aria-label="Cancel adding" className="-m-1.5 grid size-8 shrink-0 place-items-center rounded-full text-muted outline-none hover:bg-white/[0.06] hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
          ✕
        </button>
      </div>
      {place.context && <p className="mt-1 text-sm text-muted">{isPin ? `Near ${place.context}` : place.context}</p>}
      {isPin && (
        <>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {place.lat.toFixed(5)}, {place.lon.toFixed(5)}
          </p>
          <label className="mt-5 block text-sm">
            <span className="text-muted">Name</span>
            <input
              required
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 block w-full rounded-lg bg-elevated px-3 py-2 text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none focus-visible:ring-2 focus-visible:ring-visited"
            />
          </label>
          {/* Search misses places OpenStreetMap doesn't have; adding them there fixes search for everyone (Photon refreshes from OSM). */}
          <p className="mt-3 text-xs text-muted">
            Not on the map for anyone?{' '}
            <a
              href={`https://www.openstreetmap.org/edit#map=18/${place.lat.toFixed(5)}/${place.lon.toFixed(5)}`}
              target="_blank"
              rel="noreferrer"
              className="rounded text-text underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited"
            >
              Add it to OpenStreetMap<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </>
      )}

      <label className="mt-5 block text-sm">
        <span className="text-muted">When did you go? (optional)</span>
        <input
          type="date"
          max={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="mt-1.5 block w-full rounded-lg bg-elevated px-3 py-2 text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-visited"
        />
      </label>

      {site && (
        <label className="mt-5 flex items-start gap-2.5 text-sm">
          <input type="checkbox" checked={countIt} onChange={(e) => setCountIt(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-visited)]" />
          <span>
            Count as <span className="text-text">{site.name}</span>
            <span className="block text-xs text-muted">On Hot Lists: {site.lists.join(', ')}</span>
          </span>
        </label>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" disabled={add.isPending || !name.trim()} onClick={() => save('visited')} className={`${btn} bg-visited font-medium text-bg hover:opacity-90 motion-safe:transition-colors`}>
          I've been here
        </button>
        <button type="button" disabled={add.isPending || !name.trim()} onClick={() => save('wishlist')} className={`${btn} bg-elevated text-text shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-white/[0.08] motion-safe:transition-colors`}>
          Want to go
        </button>
      </div>
      {add.isError && (
        <p role="alert" className="mt-3 text-sm text-wishlist">
          Couldn't save: {add.error.message}
        </p>
      )}
    </aside>
  )
}
