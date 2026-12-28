import { useEffect, useMemo, useState } from 'react'
import { routeKm } from '../../domain/ontheway'
import { leadPhoto, stopVisit } from '../../domain/replay'
import { timelineLabel } from '../../domain/timeline'
import type { MapDestination } from '../../domain/types'
import { defaultView } from '../../lib/geo'
import ConstellationMap from '../constellation/ConstellationMap'
import { photoPath, usePhotos, useSignedUrls } from '../memories/queries'
import { useVisitsOf, type Trip } from './queries'
import { quietBtn } from './ui'

const STEP_MS = 3500
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Steps through the stops in order; the map flies to each selected stop. */
export default function TripReplay({ trip, stops }: { trip: Trip; stops: MapDestination[] }) {
  const [index, setIndex] = useState<number | null>(null) // null: overview, nothing focused yet
  const [playing, setPlaying] = useState(false)
  const [noAutoplay] = useState(reducedMotion)
  const view = useMemo(() => defaultView(stops), [stops])
  const fullRoute = useMemo(() => stops.map((s): [number, number] => [s.lon, s.lat]), [stops])
  const i = index === null ? null : Math.min(index, stops.length - 1) // a stop may be removed mid-replay
  const current = i === null ? null : stops[i]
  // The line grows up to the current stop; the overview shows it whole.
  const route = useMemo(() => (i === null ? fullRoute : fullRoute.slice(0, i + 1)), [fullRoute, i])

  // Same query keys as the page's Visits and Photos sections, so these come from the shared cache.
  const visits = useVisitsOf(useMemo(() => stops.map((s) => s.id), [stops]))
  const photos = usePhotos()
  const leads = useMemo(() => stops.map((s) => leadPhoto(s.id, trip, photos.data ?? [])), [stops, trip, photos.data])
  const urls = useSignedUrls(leads.flatMap((p) => (p ? [photoPath(p, '400')] : [])))
  const lead = i === null ? undefined : leads[i]
  const leadUrl = lead && urls.data?.get(photoPath(lead, '400'))
  const visit = current && stopVisit(current.id, trip, visits.data ?? [])

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => {
      if (i !== null && i >= stops.length - 1) setPlaying(false)
      else setIndex(i === null ? 0 : i + 1)
    }, i === null ? 0 : STEP_MS)
    return () => clearTimeout(t)
  }, [playing, i, stops.length])

  const go = (to: number) => setIndex(Math.max(0, Math.min(stops.length - 1, to)))

  return (
    <div className="mt-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-[inset_0_0_0_1px_var(--color-line)] sm:aspect-[16/9]">
        <ConstellationMap destinations={stops} view={view} selectedId={current?.id ?? null} onSelect={(id) => id && setIndex(stops.findIndex((s) => s.id === id))} pending={null} flyToSelected route={route} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => go((i ?? 1) - 1)} disabled={i === null || i === 0} className={quietBtn}>Previous</button>
        {playing ? (
          <button type="button" onClick={() => setPlaying(false)} className={quietBtn}>Pause</button>
        ) : (
          <button
            type="button"
            disabled={noAutoplay}
            onClick={() => {
              if (i !== null && i >= stops.length - 1) setIndex(null) // replay from the start
              setPlaying(true)
            }}
            className={quietBtn}
          >
            Play
          </button>
        )}
        <button type="button" onClick={() => go(i === null ? 0 : i + 1)} disabled={i === stops.length - 1} className={quietBtn}>Next</button>
        <p aria-live="polite" className="ml-1 text-sm text-muted">
          {current ? <>Stop <span className="tabular-nums">{i! + 1} of {stops.length}</span>: <span className="text-text">{current.name}</span></> : `${stops.length} ${stops.length === 1 ? 'stop' : 'stops'}`}
        </p>
      </div>
      {current && (
        <figure className="mt-3 flex items-center gap-3 rounded-xl bg-elevated p-2 pr-4 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-surface">
            {leadUrl ? <img src={leadUrl} alt={lead?.caption ?? `Photo at ${current.name}`} className="size-full object-cover" /> : <span aria-hidden className="grid size-full place-items-center text-xs text-muted">{lead ? '…' : 'No photo'}</span>}
          </div>
          <figcaption className="min-w-0 text-sm">
            <span className="block truncate text-text">{current.name}</span>
            <span className="block text-muted tabular-nums">{visit ? timelineLabel(visit) : visits.isPending ? 'Loading…' : 'No visit recorded on this journey'}</span>
          </figcaption>
        </figure>
      )}
      {stops.length > 1 && (
        <p className="mt-2 text-xs text-muted">
          ≈ <span className="tabular-nums">{Math.round(routeKm(stops)).toLocaleString('en-IN')} km</span> straight-line between stops (not road distance)
        </p>
      )}
      {noAutoplay && <p className="mt-2 text-xs text-muted">Autoplay is off because your device asks for reduced motion. Use Previous and Next to step through.</p>}
    </div>
  )
}
