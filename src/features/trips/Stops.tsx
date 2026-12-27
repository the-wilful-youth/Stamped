import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import PlaceSearch from '../constellation/PlaceSearch'
import { useDestinations } from '../constellation/queries'
import { useAddSearchedStop, useAddStop, useRemoveStop, useReorderStops, useSetPlannedDate, type Stop } from './queries'
import { field, quietBtn } from './ui'

const iconBtn = 'grid size-7 place-items-center rounded-full text-xs text-muted outline-none hover:bg-white/[0.08] hover:text-text focus-visible:ring-2 focus-visible:ring-visited disabled:cursor-not-allowed disabled:opacity-35 motion-safe:transition-colors'

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** Ordered stops: drag or up/down to reorder, a planned date each, remove; add from your places or a search. */
export default function Stops({ tripId, stops }: { tripId: string; stops: Stop[] }) {
  const reorder = useReorderStops(tripId)
  const remove = useRemoveStop()
  const setDate = useSetPlannedDate()
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')

  const writes = [reorder, remove, setDate]
  const failed = writes.find((m) => m.isError)?.error

  const moveTo = (from: number, to: number) => {
    if (to < 0 || to >= stops.length || to === from) return
    reorder.reorder(move(stops, from, to))
    setAnnounce(`${stops[from].place.name} moved to stop ${to + 1} of ${stops.length}`)
  }

  return (
    <>
      {stops.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No stops yet. Add places below.</p>
      ) : (
        <ol className="mt-3 space-y-1.5">
          {stops.map((s, i) => {
            const where = [s.place.region, s.place.countryCode].filter(Boolean).join(', ')
            return (
              <li
                key={s.id}
                draggable
                onDragStart={(e) => {
                  setDragFrom(i)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onDragOver={(e) => dragFrom !== null && e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragFrom !== null) moveTo(dragFrom, i)
                  setDragFrom(null)
                }}
                onDragEnd={() => setDragFrom(null)}
                className={`flex cursor-grab flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-elevated px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--color-line)] active:cursor-grabbing ${dragFrom === i ? 'opacity-50' : ''}`}
              >
                <span aria-hidden className="w-5 text-right text-sm text-muted tabular-nums">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <Link to={`/places/${s.place.id}`} className="rounded font-display text-lg leading-tight break-words underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-visited">{s.place.name}</Link>
                  {where && <p className="text-xs text-muted">{where}</p>}
                </div>
                <label className="flex items-center gap-2 text-xs text-muted">
                  Planned for
                  <input
                    type="date"
                    defaultValue={s.plannedDate ?? ''}
                    onBlur={(e) => e.target.value !== (s.plannedDate ?? '') && setDate.mutate({ stopId: s.id, date: e.target.value || null })}
                    aria-label={`Planned date for ${s.place.name} (a plan, not a visit)`}
                    className={`${field} px-2 py-1 text-xs`}
                  />
                </label>
                <div className="flex items-center gap-0.5">
                  <button type="button" disabled={i === 0} onClick={() => moveTo(i, i - 1)} aria-label={`Move ${s.place.name} up`} className={iconBtn}>↑</button>
                  <button type="button" disabled={i === stops.length - 1} onClick={() => moveTo(i, i + 1)} aria-label={`Move ${s.place.name} down`} className={iconBtn}>↓</button>
                  <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(s.id)} aria-label={`Remove ${s.place.name} from this journey`} className={iconBtn}>✕</button>
                </div>
              </li>
            )
          })}
        </ol>
      )}
      <p className="sr-only" aria-live="polite">{announce}</p>
      {failed && <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't save: {failed.message}</p>}
      <AddStop tripId={tripId} stops={stops} />
    </>
  )
}

function AddStop({ tripId, stops }: { tripId: string; stops: Stop[] }) {
  const { data: all = [] } = useDestinations()
  const add = useAddStop(tripId)
  const addSearched = useAddSearchedStop(tripId)
  const [filter, setFilter] = useState('')
  const [picked, setPicked] = useState('')

  const inTrip = new Set(stops.map((s) => s.place.id))
  const q = filter.trim().toLowerCase()
  const options = all
    .filter((d) => !inTrip.has(d.id) && (!q || `${d.name} ${d.region ?? ''}`.toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name))
  const choice = options.some((d) => d.id === picked) ? picked : (options[0]?.id ?? '')
  const nextPosition = stops.length ? Math.max(...stops.map((s) => s.position)) + 1 : 0
  const failed = add.error ?? addSearched.error

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (choice) add.mutate({ destinationId: choice, position: nextPosition }, { onSuccess: () => setFilter('') })
  }

  return (
    <div className="mt-5 space-y-4 rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 basis-40 text-sm">
          <span className="block text-xs text-muted">Find one of your places</span>
          <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by name or region" className={`${field} mt-1.5 w-full`} />
        </label>
        <label className="min-w-0 flex-1 basis-40 text-sm">
          <span className="block text-xs text-muted">Place</span>
          <select value={choice} onChange={(e) => setPicked(e.target.value)} disabled={!options.length} className={`${field} mt-1.5 w-full`}>
            {options.length ? options.map((d) => <option key={d.id} value={d.id}>{d.name}{d.region ? `, ${d.region}` : ''}</option>) : <option value="">No matching places</option>}
          </select>
        </label>
        <button type="submit" disabled={!choice || add.isPending} className={quietBtn}>Add stop</button>
      </form>
      <div>
        <p className="mb-1.5 text-xs text-muted">Or search for a new place (it's added to the map as planned, not to your wishlist)</p>
        <PlaceSearch onPick={(p) => addSearched.mutate(p)} />
      </div>
      {failed && <p role="alert" className="rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't add: {failed.message}</p>}
    </div>
  )
}
