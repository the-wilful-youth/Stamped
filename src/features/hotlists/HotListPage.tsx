import { lazy, Suspense, useContext, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { applyChoices, listProgress, nearbyUnlinked, type ChosenSite, type LinkedDestination } from '../../domain/progress'
import type { DestinationStatus, MapDestination } from '../../domain/types'
import { statusDot, statusLabel } from '../constellation/labels'
import Progress from './Progress'
import { SessionContext } from '../../app/session'
import { useQueuedVisits } from './visitQueue'
import { useAddCatalogPlace, useAlternatives, useChooseSite, useHotList, useLinkDestination, useLinkedDestinations, useSiteChoices, type CatalogPlace } from './queries'

const ConstellationMap = lazy(() => import('../constellation/ConstellationMap'))

const btn = 'rounded-lg px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60 motion-safe:transition-colors'
const quiet = `${btn} bg-elevated text-text shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-white/[0.08]`
const field = 'rounded-lg bg-elevated px-3 py-1.5 text-sm text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-visited'

export default function HotListPage() {
  const { slug = '' } = useParams()
  const list = useHotList(slug)
  const mine = useLinkedDestinations()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const destinations = useMemo(() => mine.data ?? [], [mine.data])
  const alternatives = useAlternatives().data
  const choices = useSiteChoices().data
  // Contested sites count as whichever location the user chose (default: the one the list names).
  const sites = useMemo(() => applyChoices(list.data?.places ?? [], alternatives ?? [], choices ?? new Map()), [list.data, alternatives, choices])
  const places = useMemo(() => sites.map((x) => x.place), [sites])
  const siteOf = useMemo(() => new Map(sites.map((x) => [x.place.id, x])), [sites])
  const progress = useMemo(() => listProgress(places, destinations), [places, destinations])

  // Unsaved sites appear as wishlist rings; the legend under the map says so in words.
  const markers = useMemo<MapDestination[]>(
    () => places.map((p) => ({ id: p.id, name: p.name, region: p.region, countryCode: p.countryCode, lat: p.lat, lon: p.lon, status: progress.statusOf.get(p.id) ?? 'wishlist', sacred: true })),
    [places, progress],
  )

  if (list.isPending) return <p className="p-6 text-sm text-muted md:p-10">Loading…</p>
  if (list.isError) return <p role="alert" className="p-6 text-sm text-wishlist md:p-10">Couldn't load this list. Try reloading.</p>
  if (!list.data)
    return (
      <div className="p-6 md:p-10">
        <h1 className="font-display text-4xl">List not found</h1>
        <Link to="/hot-lists" className="mt-4 inline-block rounded text-sm text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">Back to Hot Lists</Link>
      </div>
    )

  const l = list.data
  return (
    <div className="mx-auto max-w-4xl p-6 md:p-10">
      <Link to="/hot-lists" className="rounded text-sm text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">← Hot Lists</Link>
      <h1 className="mt-3 font-display text-4xl">{l.name}</h1>
      {l.description && <p className="mt-2 text-muted">{l.description}</p>}
      <p className="mt-2 text-xs text-muted">Source: {l.source}</p>

      <div className="mt-6 max-w-sm">
        <Progress visited={progress.visited.length} total={progress.total} label={`${l.name} progress`} />
      </div>

      <div className="relative mt-6 h-80 overflow-hidden rounded-2xl bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] md:h-96">
        <Suspense fallback={<p className="p-4 text-sm text-muted">Loading map…</p>}>
          <ConstellationMap destinations={markers} view="india" selectedId={selectedId} onSelect={setSelectedId} pending={null} flyToSelected />
        </Suspense>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-1.5 rounded-full bg-visited" />Filled: visited</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-1.5 rounded-full bg-planned" />Planned in a trip</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-1.5 rounded-full ring-1 ring-wishlist" />Ring: not visited yet, saved or not</span>
      </p>

      {mine.isError && <p role="alert" className="mt-4 text-sm text-wishlist">Couldn't load your places, so progress may be missing.</p>}

      <SiteSection title="Remaining" places={progress.remaining} siteOf={siteOf} statusOf={progress.statusOf} destinations={destinations} selectedId={selectedId} onSelect={setSelectedId} />
      <SiteSection title="Visited" places={progress.visited} siteOf={siteOf} statusOf={progress.statusOf} destinations={destinations} selectedId={selectedId} onSelect={setSelectedId} />
    </div>
  )
}

interface SectionProps {
  title: string
  places: CatalogPlace[]
  siteOf: Map<string, ChosenSite<CatalogPlace>>
  statusOf: Map<string, DestinationStatus>
  destinations: LinkedDestination[]
  selectedId: string | null
  onSelect: (id: string) => void
}

function SiteSection({ title, places, siteOf, statusOf, destinations, selectedId, onSelect }: SectionProps) {
  const id = `sites-${title.toLowerCase()}`
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="mb-3 flex items-baseline gap-2 border-b border-line pb-2 font-display text-xl">
        {title} <span className="font-sans text-sm text-muted tabular-nums">{places.length}</span>
      </h2>
      {places.length === 0 ? (
        <p className="px-3 text-sm text-muted">{title === 'Visited' ? 'None yet.' : 'You have visited every site on this list.'}</p>
      ) : (
        <ul className="space-y-2">
          {places.map((p) => (
            <SiteRow key={p.id} place={p} site={siteOf.get(p.id)} status={statusOf.get(p.id) ?? null} destinations={destinations} selected={p.id === selectedId} onSelect={() => onSelect(p.id)} />
          ))}
        </ul>
      )}
    </section>
  )
}

interface RowProps {
  place: CatalogPlace
  site: ChosenSite<CatalogPlace> | undefined
  status: DestinationStatus | null
  destinations: LinkedDestination[]
  selected: boolean
  onSelect: () => void
}

function SiteRow({ place: p, site, status, destinations, selected, onSelect }: RowProps) {
  const add = useAddCatalogPlace()
  const queued = useQueuedVisits(useContext(SessionContext)?.user.id).find((v) => v.placeId === p.id)
  const choose = useChooseSite()
  const link = useLinkDestination()
  const [logging, setLogging] = useState(false)
  const [date, setDate] = useState('')
  const [dismissed, setDismissed] = useState(false)
  const [today] = useState(() => new Date().toLocaleDateString('en-CA')) // YYYY-MM-DD, local time
  const nearby = status ? null : nearbyUnlinked(p, destinations)
  const busy = add.isPending || link.isPending || choose.isPending
  const failed = add.error ?? link.error ?? choose.error

  // The site's details let a visit made with no signal be saved on this device and sent later.
  const save = (status: 'visited' | 'wishlist', d: string | null, then?: () => void) =>
    add.mutate({ placeId: p.id, status, date: d, place: { name: p.name, lat: p.lat, lon: p.lon } }, { onSuccess: () => then?.() })
  const logVisit = (e: FormEvent) => {
    e.preventDefault()
    save('visited', date || null, () => setLogging(false))
  }

  return (
    <li className={`rounded-2xl p-4 transition-colors ${selected ? 'bg-elevated shadow-[inset_0_1px_0_#ffffff14,inset_0_0_0_1px_#ffffff28]' : 'card'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg leading-snug">
            <button type="button" onClick={onSelect} aria-current={selected ? 'true' : undefined} className="rounded text-left outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-visited">
              {p.name}
            </button>
          </h3>
          <p className="mt-0.5 text-sm text-muted">
            {[...new Set([p.city, p.region, p.countryCode].filter(Boolean))].join(', ')}
            {status && (
              <>
                {' · '}
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className={`size-1.5 rounded-full ${statusDot[status]}`} />
                  {statusLabel[status]}
                </span>
                {queued && (queued.error ? <span className="text-wishlist"> · couldn't sync: {queued.error}</span> : <span> · saved on this device, waiting to sync</span>)}
              </>
            )}
          </p>
        </div>
        {status !== 'visited' && !logging && (
          <div className="flex shrink-0 gap-2">
            <button type="button" disabled={busy} onClick={() => setLogging(true)} className={`${btn} bg-visited font-medium text-bg hover:opacity-90`}>I've been here</button>
            {!status && (
              <button type="button" disabled={busy} onClick={() => save('wishlist', null)} className={quiet}>Want to go</button>
            )}
          </div>
        )}
      </div>

      {logging && (
        <form onSubmit={logVisit} className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-sm">
            <span className="block text-xs text-muted">Date (optional)</span>
            <input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={`${field} mt-1`} />
          </label>
          <button type="submit" disabled={busy} className={`${btn} bg-visited font-medium text-bg hover:opacity-90`}>Mark visited</button>
          <button type="button" onClick={() => setLogging(false)} className={quiet}>Cancel</button>
        </form>
      )}

      {site && site.options.length > 1 && (
        <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Counts as</span>
          <select
            value={p.id}
            disabled={busy}
            onChange={(e) => choose.mutate({ placeId: site.slot.id, chosenId: e.target.value })}
            className={`${field} max-w-full`}
          >
            {site.options.map((o) => (
              <option key={o.id} value={o.id}>
                {[...new Set([o.name, o.city, o.region].filter(Boolean))].join(', ')}{o === site.slot ? ' (as listed)' : ''}
              </option>
            ))}
          </select>
        </label>
      )}

      {p.verification !== 'verified' && (
        <p className="mt-3 text-xs leading-relaxed text-muted">
          <span className="mr-1.5 rounded-full bg-sacred/10 px-2 py-0.5 font-medium text-sacred">{p.verification === 'contested' ? 'Contested' : 'Unverified location'}</span>
          {p.notes}
        </p>
      )}
      {p.verification === 'verified' && p.notes && <p className="mt-3 text-xs leading-relaxed text-muted">{p.notes}</p>}
      <p className="mt-1.5 text-xs text-muted/80">Location: {p.source}</p>

      {nearby && !dismissed && (
        <div role="group" aria-label={`Suggested match for ${p.name}`} className="mt-3 rounded-xl bg-elevated p-3 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <p className="text-sm">
            You have <span className="font-medium">{nearby.name}</span> pinned nearby. Count it for this list?
          </p>
          <div className="mt-2.5 flex gap-2">
            <button type="button" disabled={busy} onClick={() => link.mutate({ destinationId: nearby.id, placeId: p.id })} className={`${btn} bg-visited font-medium text-bg hover:opacity-90`}>Count it</button>
            <button type="button" onClick={() => setDismissed(true)} className={quiet}>Not the same place</button>
          </div>
        </div>
      )}

      {failed && (
        <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">
          Couldn't save: {failed.message}
        </p>
      )}
    </li>
  )
}
