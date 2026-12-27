import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { MapDestination } from '../../domain/types'
import { formatVisitDate } from '../../domain/dates'
import { statusLabel } from './labels'
import { useAddVisit, useArchiveDestination, useDeleteVisit, useRenameDestination, useVisits } from './queries'

const btn = 'rounded px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60'
const field = 'rounded bg-elevated px-3 py-1.5 text-sm text-text outline-none [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-visited'

/** Selected place: its visits, plus rename, add/remove visit and remove-from-map. Keyed by place id by the caller. */
export default function PreviewPanel({ destination: d, onClose }: { destination: MapDestination; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null)
  const visits = useVisits(d.id)
  const addVisit = useAddVisit(d.id)
  const deleteVisit = useDeleteVisit(d.id)
  const rename = useRenameDestination(d.id)
  const archive = useArchiveDestination(d.id)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(d.name)
  const [date, setDate] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [today] = useState(() => new Date().toLocaleDateString('en-CA')) // YYYY-MM-DD, local time

  const writes = [addVisit, deleteVisit, rename, archive]
  const busy = writes.some((m) => m.isPending)
  const failed = writes.find((m) => m.isError)?.error

  useEffect(() => ref.current?.focus(), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const saveName = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim() === d.name) return setEditing(false)
    rename.mutate(name, { onSuccess: () => setEditing(false) })
  }

  const saveVisit = (e: FormEvent) => {
    e.preventDefault()
    addVisit.mutate(date || null, { onSuccess: () => setDate('') })
  }

  const where = [d.region, d.countryCode].filter(Boolean).join(', ')
  const list = visits.data ?? []

  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-labelledby="preview-title"
      className="absolute inset-x-0 bottom-0 z-20 max-h-[70%] overflow-auto rounded-t-xl bg-surface p-5 shadow-2xl outline-none focus-visible:ring-2 focus-visible:ring-visited md:inset-x-auto md:inset-y-0 md:right-0 md:max-h-none md:w-80 md:rounded-none"
    >
      <div className="flex items-start justify-between gap-3">
        {editing ? (
          <form onSubmit={saveName} className="flex min-w-0 flex-1 flex-col gap-2">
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
                e.stopPropagation() // cancel the edit, don't close the panel
                setName(d.name)
                setEditing(false)
              }}
              className={`${field} text-base`}
            />
            <div className="flex gap-2">
              <button type="submit" disabled={busy || !name.trim()} className={`${btn} bg-visited font-medium text-bg`}>Save</button>
              <button type="button" onClick={() => { setName(d.name); setEditing(false) }} className={`${btn} bg-elevated text-text`}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="min-w-0">
            <h2 id="preview-title" className="text-lg font-semibold break-words">{d.name}</h2>
            <button type="button" onClick={() => setEditing(true)} className="rounded text-xs text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
              Rename
            </button>
          </div>
        )}
        <button type="button" onClick={onClose} aria-label="Close preview" className="-m-1 rounded px-2 py-1 text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
          ✕
        </button>
      </div>
      {where && <p className="mt-1 text-sm text-muted">{where}</p>}
      <p className="mt-3 text-sm">
        <span className="font-medium">{statusLabel[d.status]}</span>
        {d.sacred && <span className="ml-2 text-sacred">· Sacred site</span>}
      </p>

      <section aria-labelledby="visits-title" className="mt-5">
        <h3 id="visits-title" className="text-sm font-medium">Your visits</h3>
        {visits.isPending ? (
          <p className="mt-2 text-sm text-muted">Loading…</p>
        ) : visits.isError ? (
          <p role="alert" className="mt-2 text-sm text-wishlist">Couldn't load visits.</p>
        ) : list.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Not visited yet.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {list.map((v) => {
              const label = formatVisitDate(v.startDate, v.precision)
              const only = list.length === 1
              return (
                <li key={v.id} className="flex items-center justify-between gap-2 rounded bg-elevated px-3 py-1.5 text-sm">
                  <span>{label}</span>
                  <button
                    type="button"
                    disabled={busy || only}
                    title={only ? 'Your only visit. To take this place off your map, use Remove from map.' : undefined}
                    aria-label={`Remove visit: ${label}`}
                    onClick={() => deleteVisit.mutate(v.id)}
                    className="rounded px-1 text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <form onSubmit={saveVisit} className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-sm">
            <span className="block text-xs text-muted">Date (optional)</span>
            <input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={`${field} mt-1`} />
          </label>
          <button type="submit" disabled={busy} className={`${btn} bg-visited font-medium text-bg`}>
            {d.status === 'visited' ? 'Add visit' : 'Mark visited'}
          </button>
        </form>
      </section>

      <div className="mt-6 border-t border-elevated pt-4">
        {confirmRemove ? (
          <div role="group" aria-label="Confirm removal">
            <p className="text-sm">Remove {d.name} from your map? Its visits are kept but hidden.</p>
            <div className="mt-2 flex gap-2">
              <button type="button" autoFocus disabled={busy} onClick={() => archive.mutate(undefined, { onSuccess: onClose })} className={`${btn} bg-wishlist font-medium text-bg`}>
                Remove
              </button>
              <button type="button" onClick={() => setConfirmRemove(false)} className={`${btn} bg-elevated text-text`}>Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmRemove(true)} className={`${btn} -ml-3 text-muted hover:text-text`}>
            Remove from map
          </button>
        )}
      </div>

      {failed && (
        <p role="alert" className="mt-3 text-sm text-wishlist">
          Couldn't save: {failed.message}
        </p>
      )}
    </aside>
  )
}
