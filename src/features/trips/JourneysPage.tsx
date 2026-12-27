import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { groupByYear, timelineLabel } from '../../domain/timeline'
import { segmentClass } from '../constellation/labels'
import TripFieldsForm from './TripFieldsForm'
import { tripStatusLabel, useArchiveTrip, useCreateTrip, useTrips, useVisitsOf } from './queries'
import { btn, card, quietBtn, tripDates } from './ui'

export default function JourneysPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'timeline' ? 'timeline' : 'trips'
  return (
    <div className="mx-auto max-w-3xl p-6 md:p-10">
      <h1 className="font-display text-4xl">Journeys</h1>
      <div role="group" aria-label="Show" className="mt-6 inline-flex rounded-lg bg-surface p-1 shadow-[inset_0_0_0_1px_var(--color-line)]">
        <button type="button" aria-pressed={tab === 'trips'} onClick={() => setParams({})} className={segmentClass(tab === 'trips')}>Trips</button>
        <button type="button" aria-pressed={tab === 'timeline'} onClick={() => setParams({ tab: 'timeline' })} className={segmentClass(tab === 'timeline')}>Timeline</button>
      </div>
      {tab === 'trips' ? <Trips /> : <Timeline />}
    </div>
  )
}

function Trips() {
  const trips = useTrips()
  const create = useCreateTrip()
  const archive = useArchiveTrip()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const list = trips.data ?? []

  return (
    <div className="mt-8 space-y-8">
      {creating ? (
        <section aria-labelledby="new-trip" className={card}>
          <h2 id="new-trip" className="mb-4 font-display text-2xl">New journey</h2>
          <TripFieldsForm
            initial={{ name: '', status: 'planned', startDate: null, endDate: null }}
            submitLabel="Create journey"
            busy={create.isPending}
            onSubmit={(f) => create.mutate(f, { onSuccess: (id) => navigate(`/journeys/${id}`) })}
          />
          <button type="button" onClick={() => setCreating(false)} className={`${btn} -ml-3.5 mt-3 text-muted hover:text-text`}>Cancel</button>
          {create.isError && <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't create: {create.error.message}</p>}
        </section>
      ) : (
        <button type="button" onClick={() => setCreating(true)} className={quietBtn}>New journey</button>
      )}

      {trips.isPending ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : trips.isError ? (
        <p role="alert" className="text-sm text-wishlist">Couldn't load your journeys.</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-muted">No journeys yet. Create one to plan stops or group past visits.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {list.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <Link to={`/journeys/${t.id}`} className="-mx-3 min-w-0 flex-1 rounded-lg px-3 py-1.5 outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-visited">
                <span className="block font-display text-xl break-words">{t.name}</span>
                <span className="text-sm text-muted">
                  {tripStatusLabel[t.status]} · {tripDates(t.startDate, t.endDate)} · <span className="tabular-nums">{t.stopCount}</span> {t.stopCount === 1 ? 'stop' : 'stops'}
                </span>
                {t.route.length > 0 && <RoutePreview route={t.route} />}
              </Link>
              {confirmId === t.id ? (
                <div role="group" aria-label={`Confirm archiving ${t.name}`} className="flex gap-2">
                  <button type="button" autoFocus disabled={archive.isPending} onClick={() => archive.mutate(t.id, { onSuccess: () => setConfirmId(null) })} className={`${btn} bg-wishlist font-medium text-bg hover:opacity-90`}>Archive</button>
                  <button type="button" onClick={() => setConfirmId(null)} className={quietBtn}>Cancel</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmId(t.id)} aria-label={`Archive ${t.name}`} className={`${btn} text-muted hover:bg-white/[0.04] hover:text-text`}>Archive</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {archive.isError && <p role="alert" className="rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't archive: {archive.error.message}</p>}
    </div>
  )
}

const ROUTE_MAX = 5

/** "Rishikesh → Devprayag → Kedarnath …", so a trip is recognisable at a glance. */
function RoutePreview({ route }: { route: string[] }) {
  const shown = route.slice(0, ROUTE_MAX)
  const more = route.length - shown.length
  return (
    <ol aria-label="Route" className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
      {shown.map((name, i) => (
        <li key={i} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden className="text-muted">→</span>}
          <span className="rounded-full bg-elevated px-2.5 py-0.5 text-text shadow-[inset_0_0_0_1px_var(--color-line)]">{name}</span>
        </li>
      ))}
      {more > 0 && <li className="text-muted">+{more} more</li>}
    </ol>
  )
}

function Timeline() {
  const visits = useVisitsOf()
  if (visits.isPending) return <p className="mt-8 text-sm text-muted">Loading…</p>
  if (visits.isError) return <p role="alert" className="mt-8 text-sm text-wishlist">Couldn't load your visits.</p>
  if (visits.data.length === 0) return <p className="mt-8 text-sm text-muted">No visits yet. Mark a place visited on My Constellation and it shows up here.</p>
  return (
    <div className="mt-8 space-y-10">
      {groupByYear(visits.data).map((g) => (
        <section key={g.year} aria-labelledby={`year-${g.year}`}>
          <h2 id={`year-${g.year}`} className="mb-3 flex items-baseline gap-2 border-b border-line pb-2 font-display text-xl">
            {g.year} <span className="font-sans text-sm text-muted tabular-nums">{g.items.length}</span>
          </h2>
          <ol className="space-y-0.5">
            {g.items.map((v) => (
              <li key={v.id} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2">
                <span className="w-28 shrink-0 text-sm text-muted tabular-nums">{timelineLabel(v)}</span>
                <Link to={`/places/${v.place.id}`} className="rounded underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-visited">{v.place.name}</Link>
                <span className="text-sm text-muted">{[v.place.region, v.place.countryCode].filter(Boolean).join(', ')}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
