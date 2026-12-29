import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { formatVisitDate, type DatePrecision } from '../../domain/dates'
import { statusDot, statusLabel } from '../constellation/labels'
import { useArchiveDestination, useDeleteVisit, useDestinations, useRenameDestination } from '../constellation/queries'
import PlacePhotos from '../memories/PlacePhotos'
import WishForm from '../wishlist/WishForm'
import { useWishEntries } from '../wishlist/queries'
import { useAddDatedVisit, useFullVisits, usePlace, useSavePlaceNotes, useSaveVisitDetails, type FullVisit, type Place } from './queries'
import { btn, card, field, primaryBtn, secondaryBtn, sectionTitle, textLink } from './ui'
import { toStartDate } from './visitDate'
import TagInput from './TagInput'
import { useVisitMeta } from '../constellation/visitMeta'
import NearbyHotListSites from '../discovery/NearbyHotListSites'
import CityHighlights from '../discovery/CityHighlights'
import FromHome from './FromHome'

const backLink = `${textLink} text-sm`

export default function DestinationPage() {
  const { id = '' } = useParams()
  const place = usePlace(id)

  if (place.isPending) return <Frame><p className="mt-8 text-sm text-muted">Loading…</p></Frame>
  if (place.isError) return <Frame><p role="alert" className="mt-8 text-sm text-wishlist">Couldn't load this place. Try reloading.</p></Frame>
  if (!place.data || place.data.archived)
    return (
      <Frame>
        <h1 className="mt-6 font-display text-4xl">Place not found</h1>
        <p className="mt-3 text-sm text-muted">
          {place.data ? 'This place was removed from your map.' : "This place doesn't exist or isn't yours."}
        </p>
      </Frame>
    )
  return <PlaceDetail key={place.data.id} place={place.data} />
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl p-6 md:p-10">
      <Link to="/" className={backLink}>Back to map</Link>
      {children}
    </div>
  )
}

function PlaceDetail({ place: p }: { place: Place }) {
  const navigate = useNavigate()
  // Status and sacred come from the view; a place with no visit or wish left isn't in it.
  const row = useDestinations().data?.find((d) => d.id === p.id)
  const wish = useWishEntries().data?.find((w) => w.destinationId === p.id)
  const rename = useRenameDestination(p.id)
  // mutateAsync, not mutate's onSuccess: the refetch shows this place as removed and unmounts this component first,
  // and TanStack drops per-call callbacks of an unmounted component. The error still shows through archive.error.
  const archive = useArchiveDestination(p.id)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(p.name)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const where = [p.region, p.countryCode].filter(Boolean).join(', ')
  const failed = rename.error ?? archive.error

  const saveName = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim() === p.name) return setEditing(false)
    rename.mutate(name, { onSuccess: () => setEditing(false) })
  }

  return (
    <Frame>
      <header className="mt-6">
        {editing ? (
          <form onSubmit={saveName} className="flex flex-col gap-2">
            <label className="sr-only" htmlFor="rename">Place name</label>
            <input
              id="rename"
              autoFocus
              required
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Escape') return
                setName(p.name)
                setEditing(false)
              }}
              className={`${field} font-display text-2xl`}
            />
            <div className="flex gap-2">
              <button type="submit" disabled={rename.isPending || !name.trim()} className={primaryBtn}>Save</button>
              <button type="button" onClick={() => { setName(p.name); setEditing(false) }} className={secondaryBtn}>Cancel</button>
            </div>
          </form>
        ) : (
          <>
            <h1 className="font-display text-4xl leading-tight break-words">{p.name}</h1>
            <button type="button" onClick={() => setEditing(true)} className={`${textLink} mt-1 text-xs`}>Rename</button>
          </>
        )}
        {where && <p className="mt-2 text-sm text-muted">{where}</p>}
        {row && <FromHome lat={row.lat} lon={row.lon} />}
        {row && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-elevated px-2.5 py-1 text-xs font-medium shadow-[inset_0_0_0_1px_var(--color-line)]">
              <span aria-hidden className={`size-1.5 rounded-full ${statusDot[row.status]}`} />
              {statusLabel[row.status]}
            </span>
            {row.sacred && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sacred/10 px-2.5 py-1 text-xs font-medium text-sacred shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-sacred)_30%,transparent)]">
                <span aria-hidden className="size-1.5 rotate-45 bg-sacred" />
                Sacred site
              </span>
            )}
          </div>
        )}
      </header>

      <Visits destinationId={p.id} visited={row?.status === 'visited'} />

      <PlaceNotes placeId={p.id} initial={p.bestTimeNotes ?? ''} />

      <CityHighlights name={p.name} destinationId={p.id} />

      {row && <NearbyHotListSites lat={row.lat} lon={row.lon} />}

      {/* Wishlist only matters until the first visit; visited places leave To Visit. */}
      {row?.status !== 'visited' && (
        <section aria-labelledby="wish-title" className={`mt-6 ${card}`}>
          <h2 id="wish-title" className={sectionTitle}>Wishlist</h2>
          <div className="mt-4">
            <WishForm key={wish ? 'entry' : 'none'} destinationId={p.id} priority={wish?.priority ?? null} reason={wish?.reason ?? null} />
          </div>
        </section>
      )}

      <section aria-labelledby="photos-title" className={`mt-6 ${card}`}>
        <h2 id="photos-title" className={sectionTitle}>Photos</h2>
        <div className="mt-4">
          <PlacePhotos destinationId={p.id} />
        </div>
      </section>

      <div className="mt-6">
        {confirmRemove ? (
          <div role="group" aria-label="Confirm removal" className="rounded-xl bg-surface p-4 shadow-[inset_0_0_0_1px_var(--color-line)]">
            <p className="text-sm leading-snug">Remove <span className="font-medium">{p.name}</span> from your map? Its visits are kept but hidden.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" autoFocus disabled={archive.isPending} onClick={() => archive.mutateAsync().then(() => navigate('/'), () => undefined)} className={`${btn} bg-wishlist font-medium text-bg hover:opacity-90`}>
                Remove
              </button>
              <button type="button" onClick={() => setConfirmRemove(false)} className={secondaryBtn}>Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmRemove(true)} className={`${btn} -ml-3.5 text-muted hover:bg-white/[0.04] hover:text-text`}>
            Remove from map
          </button>
        )}
      </div>

      {failed && <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't save: {failed.message}</p>}
    </Frame>
  )
}

function PlaceNotes({ placeId, initial }: { placeId: string; initial: string }) {
  const save = useSavePlaceNotes(placeId)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(initial)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate(text, { onSuccess: () => setEditing(false) })
  }
  return (
    <section aria-labelledby="place-notes-title" className={`mt-6 ${card}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="place-notes-title" className={sectionTitle}>Quick notes & best time to visit</h2>
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className={`${textLink} text-xs`}>
            {initial ? 'Edit' : 'Add note'}
          </button>
        )}
      </div>
      {editing ? (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
          <label className="sr-only" htmlFor="best-time-notes">Quick notes and best time to visit</label>
          <textarea
            id="best-time-notes"
            autoFocus
            rows={3}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Temple closes 12–4 PM. Best in Oct–Nov; avoid July landslides."
            className={`${field} w-full`}
          />
          <div className="flex gap-2">
            <button type="submit" disabled={save.isPending} className={primaryBtn}>Save</button>
            <button type="button" onClick={() => { setText(initial); setEditing(false) }} className={secondaryBtn}>Cancel</button>
          </div>
        </form>
      ) : initial ? (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{initial}</p>
      ) : (
        <p className="mt-2 text-sm text-muted">Keep practical reminders here — timings, season, or a favourite café.</p>
      )}
      {save.isError && <p role="alert" className="mt-2 text-sm text-wishlist">Couldn't save: {save.error.message}</p>}
    </section>
  )
}

function Visits({ destinationId, visited }: { destinationId: string; visited: boolean }) {
  const visits = useFullVisits(destinationId)
  const list = visits.data ?? []
  return (
    <section aria-labelledby="visits-title" className={`mt-8 ${card}`}>
      <div className="flex items-baseline justify-between">
        <h2 id="visits-title" className={sectionTitle}>Your visits</h2>
        {list.length > 0 && <span className="text-xs text-muted tabular-nums">{list.length}</span>}
      </div>
      {visits.isPending ? (
        <p className="mt-3 text-sm text-muted">Loading…</p>
      ) : visits.isError ? (
        <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't load visits.</p>
      ) : list.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Not visited yet.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {list.map((v) => <VisitRow key={v.id} visit={v} destinationId={destinationId} only={list.length === 1} />)}
        </ul>
      )}
      <AddVisit destinationId={destinationId} visited={visited} />
    </section>
  )
}

function VisitRow({ visit: v, destinationId, only }: { visit: FullVisit; destinationId: string; only: boolean }) {
  const del = useDeleteVisit(destinationId)
  const save = useSaveVisitDetails()
  const known = useVisitMeta().data?.tags.map(([t]) => t) ?? []
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState(v.note ?? '')
  const [tags, setTags] = useState(v.tags)
  const [companions, setCompanions] = useState(v.companions ?? '')
  const label = formatVisitDate(v.startDate, v.precision)
  const failed = del.error ?? save.error
  const hasDetails = Boolean(v.note || v.tags.length || v.companions)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate({ visitId: v.id, note, tags, companions }, { onSuccess: () => setEditing(false) })
  }
  const cancel = () => {
    setNote(v.note ?? '')
    setTags(v.tags)
    setCompanions(v.companions ?? '')
    setEditing(false)
  }

  return (
    <li className="rounded-lg bg-elevated px-3.5 py-3 text-sm shadow-[inset_0_0_0_1px_var(--color-line)]">
      <div className="flex items-center justify-between gap-2">
        <span className="tabular-nums">{label}</span>
        <div className="flex items-center gap-3 text-xs">
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className={textLink}>
              {hasDetails ? 'Edit details' : 'Add note or tags'}<span className="sr-only">: {label}</span>
            </button>
          )}
          <button
            type="button"
            disabled={del.isPending || only}
            title={only ? 'Your only visit. To take this place off your map, use Remove from map.' : undefined}
            onClick={() => del.mutate(v.id)}
            className={`${textLink} disabled:cursor-not-allowed disabled:opacity-35`}
          >
            Delete<span className="sr-only"> visit: {label}</span>
          </button>
        </div>
      </div>
      {editing ? (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-3">
          <div>
            <label className="block text-xs text-muted" htmlFor={`note-${v.id}`}>Note</label>
            <textarea id={`note-${v.id}`} autoFocus rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} mt-1.5 w-full`} />
          </div>
          <TagInput value={tags} onChange={setTags} known={known} />
          <div>
            <label className="block text-xs text-muted" htmlFor={`with-${v.id}`}>Who you went with</label>
            <input id={`with-${v.id}`} maxLength={200} value={companions} onChange={(e) => setCompanions(e.target.value)} placeholder="e.g. Asha and Dev" className={`${field} mt-1.5 w-full`} />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={save.isPending} className={primaryBtn}>Save</button>
            <button type="button" onClick={cancel} className={secondaryBtn}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          {v.note && <p className="mt-2 whitespace-pre-wrap text-muted">{v.note}</p>}
          {v.companions && <p className="mt-2 text-muted">With {v.companions}</p>}
          {v.tags.length > 0 && (
            <ul aria-label="Tags" className="mt-2 flex flex-wrap gap-1.5">
              {v.tags.map((t) => <li key={t} className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-muted shadow-[inset_0_0_0_1px_var(--color-line)]">{t}</li>)}
            </ul>
          )}
        </>
      )}
      {failed && <p role="alert" className="mt-2 text-sm text-wishlist">Couldn't save: {failed.message}</p>}
    </li>
  )
}

const precisions: { value: DatePrecision; label: string }[] = [
  { value: 'day', label: 'Exact day' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
  { value: 'unknown', label: "Don't remember" },
]

function AddVisit({ destinationId, visited }: { destinationId: string; visited: boolean }) {
  const add = useAddDatedVisit(destinationId)
  const [precision, setPrecision] = useState<DatePrecision>('day')
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [today] = useState(() => new Date().toLocaleDateString('en-CA')) // YYYY-MM-DD, local time

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const startDate = toStartDate(precision, value, today)
    setInvalid(startDate === undefined)
    if (startDate === undefined) return
    add.mutate({ startDate, precision }, { onSuccess: () => setValue('') })
  }

  const input = {
    day: { type: 'date', max: today },
    month: { type: 'month', max: today.slice(0, 7), placeholder: 'YYYY-MM' },
    year: { type: 'number', min: 1900, max: today.slice(0, 4), placeholder: 'YYYY' },
    unknown: null,
  }[precision]

  return (
    <form onSubmit={submit} noValidate className="mt-5 border-t border-line pt-5">
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm">
          <span className="block text-xs text-muted">When</span>
          <select value={precision} onChange={(e) => { setPrecision(e.target.value as DatePrecision); setValue(''); setInvalid(false) }} className={`${field} mt-1.5`}>
            {precisions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
        {input && (
          <label className="min-w-36 flex-1 text-sm">
            <span className="block text-xs text-muted">Date</span>
            <input
              {...input}
              required
              value={value}
              aria-invalid={invalid}
              aria-describedby={invalid ? 'visit-date-error' : undefined}
              onChange={(e) => setValue(e.target.value)}
              className={`${field} mt-1.5 w-full`}
            />
          </label>
        )}
        <button type="submit" disabled={add.isPending} className={`${primaryBtn} shrink-0`}>{visited ? 'Add visit' : 'Mark visited'}</button>
      </div>
      {invalid && <p id="visit-date-error" role="alert" className="mt-2 text-sm text-wishlist">Enter a real date that isn't in the future.</p>}
      {add.isError && <p role="alert" className="mt-2 text-sm text-wishlist">Couldn't save: {add.error.message}</p>}
    </form>
  )
}
