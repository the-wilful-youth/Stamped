import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useToast } from '../../app/toastContext'
import { supabase } from '../../lib/supabase'
import type { MapDestination } from '../../domain/types'
import { formatVisitDate } from '../../domain/dates'
import { statusDot, statusLabel } from './labels'
import { useAddVisit, useArchiveDestination, useDeleteVisit, useRenameDestination, useVisits } from './queries'

const btn = 'rounded-lg px-3.5 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60 motion-safe:transition-colors'
const field = 'rounded-lg bg-elevated px-3 py-2 text-sm text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-visited'

/** Selected place: its visits, plus rename, add/remove visit and remove-from-map. Keyed by place id by the caller. */
export default function PreviewPanel({ destination: d, onClose }: { destination: MapDestination; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null)
  const visits = useVisits(d.id)
  const addVisit = useAddVisit(d.id)
  const deleteVisit = useDeleteVisit(d.id)
  const rename = useRenameDestination(d.id)
  const archive = useArchiveDestination(d.id)
  const toast = useToast()
  const qc = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(d.name)
  const [date, setDate] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [today] = useState(() => new Date().toLocaleDateString('en-CA')) // YYYY-MM-DD, local time

  const writes = [addVisit, deleteVisit, rename, archive]
  const busy = writes.some((m) => m.isPending)
  const failed = writes.find((m) => m.isError)?.error

  useEffect(() => ref.current?.focus(), [])

  // Track editing in a ref so Escape cancels an active rename instead of closing the panel.
  const editingRef = useRef(editing)
  useEffect(() => {
    editingRef.current = editing
  }, [editing])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (editingRef.current) return
      onClose()
    }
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
      className="panel-in absolute inset-x-0 bottom-0 z-20 max-h-[75%] overflow-auto rounded-t-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line),0_-12px_40px_-12px_#000] outline-none focus-visible:ring-2 focus-visible:ring-visited md:inset-x-auto md:bottom-auto md:right-5 md:top-5 md:max-h-[calc(100%-2.5rem)] md:w-[22rem] md:rounded-2xl md:shadow-[inset_0_0_0_1px_var(--color-line),0_24px_60px_-16px_#000]"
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
                setName(d.name)
                setEditing(false)
              }}
              className={`${field} text-base`}
            />
            <div className="flex gap-2">
              <button type="submit" disabled={busy || !name.trim()} className={`${btn} bg-visited font-medium text-bg hover:opacity-90`}>Save</button>
              <button type="button" onClick={() => { setName(d.name); setEditing(false) }} className={`${btn} bg-elevated text-text shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-white/[0.08]`}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="min-w-0">
            <h2 id="preview-title" className="font-display text-2xl leading-tight break-words">{d.name}</h2>
            <div className="mt-1 flex gap-3 text-xs">
              <button type="button" onClick={() => setEditing(true)} className="rounded text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
                Rename
              </button>
              <Link to={`/places/${d.id}`} className="rounded text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
                Open details
              </Link>
            </div>
          </div>
        )}
        <button type="button" onClick={onClose} aria-label="Close preview" className="-m-1.5 grid size-8 shrink-0 place-items-center rounded-full text-muted outline-none hover:bg-white/[0.06] hover:text-text focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors">
          ✕
        </button>
      </div>

      {where && <p className="mt-1.5 text-sm text-muted">{where}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-elevated px-2.5 py-1 text-xs font-medium shadow-[inset_0_0_0_1px_var(--color-line)]">
          <span aria-hidden className={`size-1.5 rounded-full ${statusDot[d.status]}`} />
          {statusLabel[d.status]}
        </span>
        {d.sacred && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sacred/10 px-2.5 py-1 text-xs font-medium text-sacred shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-sacred)_30%,transparent)]">
            <span aria-hidden className="size-1.5 rotate-45 bg-sacred" />
            Sacred site
          </span>
        )}
      </div>

      <section aria-labelledby="visits-title" className="mt-6 border-t border-line pt-5">
        <div className="flex items-baseline justify-between">
          <h3 id="visits-title" className="text-sm font-medium text-muted">Your visits</h3>
          {list.length > 0 && <span className="text-xs text-muted tabular-nums">{list.length}</span>}
        </div>
        {visits.isPending ? (
          <p className="mt-2.5 text-sm text-muted">Loading…</p>
        ) : visits.isError ? (
          <p role="alert" className="mt-2.5 text-sm text-wishlist">Couldn't load visits.</p>
        ) : list.length === 0 ? (
          <p className="mt-2.5 text-sm text-muted">Not visited yet.</p>
        ) : (
          <ul className="mt-2.5 space-y-1.5">
            {list.map((v) => {
              const label = formatVisitDate(v.startDate, v.precision)
              const only = list.length === 1
              return (
                <li key={v.id} className="flex items-center justify-between gap-2 rounded-lg bg-elevated px-3 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)]">
                  <span className="tabular-nums">{label}</span>
                  <button
                    type="button"
                    disabled={busy || only}
                    title={only ? 'Your only visit. To take this place off your map, use Remove from map.' : undefined}
                    aria-label={`Remove visit: ${label}`}
                    onClick={() => deleteVisit.mutate(v.id)}
                    className="grid size-6 place-items-center rounded-full text-xs text-muted outline-none hover:bg-white/[0.08] hover:text-text focus-visible:ring-2 focus-visible:ring-visited disabled:cursor-not-allowed disabled:opacity-35 motion-safe:transition-colors"
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <form onSubmit={saveVisit} className="mt-4 flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-sm">
            <span className="block text-xs text-muted">Date (optional)</span>
            <input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={`${field} mt-1.5 w-full`} />
          </label>
          <button type="submit" disabled={busy} className={`${btn} shrink-0 bg-visited font-medium text-bg hover:opacity-90`}>
            {d.status === 'visited' ? 'Add visit' : 'Mark visited'}
          </button>
        </form>
      </section>

      <div className="mt-6 border-t border-line pt-4">
        {confirmRemove ? (
          <div role="group" aria-label="Confirm removal" className="rounded-xl bg-elevated p-3.5 shadow-[inset_0_0_0_1px_var(--color-line)]">
            <p className="text-sm leading-snug">Remove <span className="font-medium">{d.name}</span> from your map? Its visits are kept but hidden.</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                autoFocus
                disabled={busy}
                onClick={() =>
                  archive.mutate(undefined, {
                    onSuccess: () => {
                      const placeId = d.id
                      const placeName = d.name
                      onClose()
                      toast({
                        text: `Removed ${placeName} from your map.`,
                        actionLabel: 'Undo',
                        onAction: () => {
                          void supabase
                            .from('destinations')
                            .update({ archived_at: null })
                            .eq('id', placeId)
                            .then(({ error }) => {
                              if (!error) void qc.invalidateQueries({ queryKey: ['destinations'] })
                            })
                        },
                      })
                    },
                  })
                }
                className={`${btn} bg-wishlist font-medium text-bg hover:opacity-90`}
              >
                Remove
              </button>
              <button type="button" onClick={() => setConfirmRemove(false)} className={`${btn} bg-surface text-text shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-white/[0.06]`}>Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmRemove(true)} className={`${btn} -ml-3.5 text-muted hover:bg-white/[0.04] hover:text-text`}>
            Remove from map
          </button>
        )}
      </div>

      {failed && (
        <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">
          Couldn't save: {failed.message}
        </p>
      )}
    </aside>
  )
}
