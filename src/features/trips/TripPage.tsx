import { Suspense, lazy, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { MapDestination } from '../../domain/types'
import { useDestinations } from '../constellation/queries'
import OnTheWay from './OnTheWay'
import Stops from './Stops'
import TripFieldsForm from './TripFieldsForm'
import TripPhotos from './TripPhotos'
import TripShare from './TripShare'
import TripChecklist from './TripChecklist'
import PrintButton from '../../app/PrintButton'
import TripVisits from './TripVisits'
import { tripStatusLabel, useStops, useTrip, useUpdateTrip, type Trip } from './queries'
import { btn, sectionTitle, tripDates } from './ui'

const TripReplay = lazy(() => import('./TripReplay')) // MapLibre loads only when a trip with stops is open

export default function TripPage() {
  const { id = '' } = useParams()
  const trip = useTrip(id)
  if (trip.isPending) return <p className="p-6 text-sm text-muted md:p-10">Loading…</p>
  if (trip.isError) return <p role="alert" className="p-6 text-sm text-wishlist md:p-10">Couldn't load this journey.</p>
  if (!trip.data)
    return (
      <div className="p-6 md:p-10">
        <p className="text-sm text-muted">This journey doesn't exist or was archived.</p>
        <Link to="/journeys" className="mt-2 inline-block rounded text-sm underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited">All journeys</Link>
      </div>
    )
  return <TripView key={trip.data.id} trip={trip.data} />
}

function TripView({ trip }: { trip: Trip }) {
  const stops = useStops(trip.id)
  const { data: all = [] } = useDestinations()
  const update = useUpdateTrip(trip.id)
  const [editing, setEditing] = useState(false)
  const list = useMemo(() => stops.data ?? [], [stops.data])

  // Map markers keep the place's real status colour; a place off the map (e.g. a past trip's unvisited stop) shows as planned.
  const mapStops = useMemo((): MapDestination[] => {
    const byId = new Map(all.map((d) => [d.id, d]))
    return list.map(({ place: p }) => byId.get(p.id) ?? { ...p, status: 'planned', sacred: false })
  }, [list, all])

  return (
    <div className="mx-auto max-w-3xl p-6 md:p-10">
      <div className="flex items-center justify-between gap-3">
        <Link to="/journeys" className="rounded text-sm text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">← Journeys</Link>
        <PrintButton label="Print this journey" />
      </div>
      {editing ? (
        <section aria-label="Edit journey" className="mt-4 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <TripFieldsForm
            initial={trip}
            withNotes
            submitLabel="Save"
            busy={update.isPending}
            onSubmit={(f) => update.mutate(f, { onSuccess: () => setEditing(false) })}
          />
          <button type="button" onClick={() => setEditing(false)} className={`${btn} -ml-3.5 mt-3 text-muted hover:text-text`}>Cancel</button>
          {update.isError && <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't save: {update.error.message}</p>}
        </section>
      ) : (
        <header className="mt-4">
          <h1 className="font-display text-4xl break-words">{trip.name}</h1>
          <p className="mt-2 text-sm text-muted">{tripStatusLabel[trip.status]} · {tripDates(trip.startDate, trip.endDate)}</p>
          {trip.notes && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{trip.notes}</p>}
          <button type="button" onClick={() => setEditing(true)} className="mt-3 rounded text-xs text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
            Edit details
          </button>
        </header>
      )}

      {mapStops.length > 0 && (
        <section aria-labelledby="replay-title" className="mt-10">
          <h2 id="replay-title" className={sectionTitle}>Replay</h2>
          <Suspense fallback={<div className="mt-3 aspect-[4/3] rounded-2xl bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] sm:aspect-[16/9]" />}>
            <TripReplay trip={trip} stops={mapStops} />
          </Suspense>
        </section>
      )}

      <section aria-labelledby="stops-title" className="mt-10">
        <h2 id="stops-title" className={sectionTitle}>Stops</h2>
        {stops.isPending ? (
          <p className="mt-3 text-sm text-muted">Loading…</p>
        ) : stops.isError ? (
          <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't load stops.</p>
        ) : (
          <Stops tripId={trip.id} stops={list} />
        )}
      </section>

      {list.length > 1 && (
        <section aria-labelledby="on-the-way-title" className="mt-10">
          <h2 id="on-the-way-title" className={sectionTitle}>On the way</h2>
          <OnTheWay tripId={trip.id} stops={list} />
        </section>
      )}

      <section aria-labelledby="trip-checklist-title" className="mt-10">
        <h2 id="trip-checklist-title" className={sectionTitle}>Packing & checklist</h2>
        <TripChecklist tripId={trip.id} />
      </section>

      <section aria-labelledby="trip-visits-title" className="mt-10">
        <h2 id="trip-visits-title" className={sectionTitle}>Visits on this journey</h2>
        <TripVisits tripId={trip.id} destinationIds={list.map((s) => s.place.id)} />
      </section>

      <section aria-labelledby="trip-photos-title" className="mt-10">
        <h2 id="trip-photos-title" className={sectionTitle}>Photos from these dates</h2>
        <TripPhotos trip={trip} />
      </section>

      <TripShare tripId={trip.id} />
    </div>
  )
}
