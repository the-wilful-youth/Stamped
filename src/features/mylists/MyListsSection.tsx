import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import type { MapDestination } from '../../domain/types'
import { useDestinations } from '../constellation/queries'
import Progress from '../hotlists/Progress'
import { field, primaryBtn, secondaryBtn, textLink } from '../destinations/ui'
import { useAddItem, useCreateList, useDeleteList, useMyLists, useRemoveItem, useUpdateList, type ListFields, type MyList } from './queries'
import { LIST_TEMPLATES } from './templates'

const statusLabel = { visited: 'Visited', planned: 'Planned', wishlist: 'Wishlist' } as const
const alert = 'rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist'

/** Name and description inputs, shared by "New list" and "Edit". */
function ListForm({ initial, submitLabel, busy, onSubmit, onCancel }: { initial: ListFields; submitLabel: string; busy: boolean; onSubmit: (f: ListFields) => void; onCancel?: () => void }) {
  const [f, setF] = useState(initial)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (f.name.trim()) onSubmit(f)
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <label className="min-w-0 flex-1 basis-48 text-sm">
        <span className="block text-xs text-muted">Name</span>
        <input required maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Forts of Maharashtra" className={`${field} mt-1.5 w-full`} />
      </label>
      <label className="min-w-0 flex-[2] basis-60 text-sm">
        <span className="block text-xs text-muted">Description (optional)</span>
        <input maxLength={500} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={`${field} mt-1.5 w-full`} />
      </label>
      <button type="submit" disabled={busy || !f.name.trim()} className={primaryBtn}>{submitLabel}</button>
      {onCancel && <button type="button" onClick={onCancel} className={secondaryBtn}>Cancel</button>}
    </form>
  )
}

export default function MyListsSection({ embedded = false }: { embedded?: boolean }) {
  const lists = useMyLists()
  const destinations = useDestinations()
  const create = useCreateList()
  const [formKey, setFormKey] = useState(0) // remounts the form to clear it after a save
  const [open, setOpen] = useState<string | null>(null)
  const byId = new Map((destinations.data ?? []).map((d) => [d.id, d]))

  return (
    <section aria-labelledby="my-lists" className={embedded ? '' : 'mt-14'}>
      {!embedded && (
        <>
          <h2 id="my-lists" className="font-display text-3xl">My lists</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">Your own checklists of places you've saved. Only a recorded visit counts toward progress.</p>
        </>
      )}
      {embedded && <h2 id="my-lists" className="sr-only">Your custom lists</h2>}

      <div className={`${embedded ? '' : 'mt-6'} rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)]`}>
        <ListForm key={formKey} initial={{ name: '', description: '' }} submitLabel="Create list" busy={create.isPending} onSubmit={(f) => create.mutate(f, { onSuccess: () => setFormKey((k) => k + 1) })} />
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3.5 text-xs">
          <span className="text-muted">Quick templates:</span>
          {LIST_TEMPLATES.map((tpl) => (
            <button
              key={tpl.name}
              type="button"
              disabled={create.isPending}
              onClick={() => create.mutate(tpl)}
              className="rounded-full bg-elevated px-3 py-1 text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60 motion-safe:transition-colors"
            >
              + {tpl.name}
            </button>
          ))}
        </div>
        {create.isError && <p role="alert" className={`mt-3 ${alert}`}>Couldn't create the list: {create.error.message}</p>}
      </div>

      {lists.isPending ? (
        <p className="mt-6 text-sm text-muted">Loading…</p>
      ) : lists.isError ? (
        <p role="alert" className="mt-6 text-sm text-wishlist">Couldn't load your lists. Try reloading.</p>
      ) : lists.data.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No lists yet. Name one above, then add places from your atlas.</p>
      ) : (
        <ul className="mt-6 grid gap-5">
          {lists.data.map((l) => (
            <ListCard key={l.id} list={l} byId={byId} open={open === l.id} onToggle={() => setOpen(open === l.id ? null : l.id)} />
          ))}
        </ul>
      )}
    </section>
  )
}

function ListCard({ list: l, byId, open, onToggle }: { list: MyList; byId: Map<string, MapDestination>; open: boolean; onToggle: () => void }) {
  // Items whose place was removed from the atlas drop out (the row cascades only on a hard delete).
  const places = l.items.flatMap((i) => byId.get(i.destinationId) ?? [])
  const visited = places.filter((p) => p.status === 'visited').length
  const panelId = `list-${l.id}`
  return (
    <li className="rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-2xl leading-snug break-words">{l.name}</h3>
          {l.description && <p className="mt-2 text-sm leading-relaxed text-muted">{l.description}</p>}
        </div>
        <button type="button" aria-expanded={open} aria-controls={panelId} onClick={onToggle} className={`shrink-0 ${secondaryBtn}`}>
          {open ? 'Close' : 'Open'}
        </button>
      </div>
      <div className="mt-5">
        {places.length ? (
          <Progress visited={visited} total={places.length} label={`${l.name} progress`} />
        ) : (
          <p className="text-xs text-muted">No places yet.</p>
        )}
      </div>
      {open && <ListDetail id={panelId} list={l} places={places} byId={byId} onDeleted={onToggle} />}
    </li>
  )
}

function ListDetail({ id, list: l, places, byId, onDeleted }: { id: string; list: MyList; places: MapDestination[]; byId: Map<string, MapDestination>; onDeleted: () => void }) {
  const add = useAddItem(l.id)
  const remove = useRemoveItem(l.id)
  const update = useUpdateList(l.id)
  const del = useDeleteList()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [filter, setFilter] = useState('')
  const [picked, setPicked] = useState('')

  const inList = new Set(l.items.map((i) => i.destinationId))
  const q = filter.trim().toLowerCase()
  const options = [...byId.values()]
    .filter((d) => !inList.has(d.id) && (!q || `${d.name} ${d.region ?? ''}`.toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name))
  const choice = options.some((d) => d.id === picked) ? picked : (options[0]?.id ?? '')
  const nextPosition = l.items.length ? Math.max(...l.items.map((i) => i.position)) + 1 : 0
  const failed = add.error ?? remove.error ?? update.error ?? del.error

  const submitAdd = (e: FormEvent) => {
    e.preventDefault()
    if (choice) add.mutate({ destinationId: choice, position: nextPosition }, { onSuccess: () => setFilter('') })
  }

  return (
    <div id={id} className="mt-6 space-y-5 border-t border-line pt-5">
      {places.length > 0 && (
        <ul className="divide-y divide-line">
          {places.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0">
                <Link to={`/places/${p.id}`} className="rounded text-text outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-visited">{p.name}</Link>
                {p.region && <span className="text-muted">, {p.region}</span>}
              </span>
              <span className="flex shrink-0 items-center gap-3">
                <span className={`text-xs ${p.status === 'visited' ? 'text-visited' : 'text-muted'}`}>{statusLabel[p.status]}</span>
                <button type="button" aria-label={`Remove ${p.name} from ${l.name}`} disabled={remove.isPending} onClick={() => remove.mutate(p.id)} className={textLink}>
                  Remove
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submitAdd} className="flex flex-wrap items-end gap-2">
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
        <button type="submit" disabled={!choice || add.isPending} className={secondaryBtn}>Add to list</button>
      </form>

      {editing ? (
        <ListForm
          initial={{ name: l.name, description: l.description ?? '' }}
          submitLabel="Save"
          busy={update.isPending}
          onSubmit={(f) => update.mutate(f, { onSuccess: () => setEditing(false) })}
          onCancel={() => setEditing(false)}
        />
      ) : confirming ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-text">Delete “{l.name}”? Your places stay on the map.</span>
          <button type="button" disabled={del.isPending} onClick={() => del.mutate(l.id, { onSuccess: onDeleted })} className={`${secondaryBtn} text-wishlist`}>Delete list</button>
          <button type="button" onClick={() => setConfirming(false)} className={secondaryBtn}>Cancel</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setEditing(true)} className={secondaryBtn}>Rename</button>
          <button type="button" onClick={() => setConfirming(true)} className={secondaryBtn}>Delete…</button>
        </div>
      )}

      {failed && <p role="alert" className={alert}>Couldn't save: {failed.message}</p>}
    </div>
  )
}
