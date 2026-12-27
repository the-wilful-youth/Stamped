import { useState } from 'react'
import { Link } from 'react-router'
import { formatVisitDate } from '../../domain/dates'
import { useDestinations } from '../constellation/queries'
import Lightbox from './Lightbox'
import MemoryForm from './MemoryForm'
import PhotoGrid from './PhotoGrid'
import { useDeleteMemory, useMemories, usePhotos, type Memory } from './queries'
import { danger, primary, quiet, secondary } from './ui'

export default function MemoryList() {
  const memories = useMemories()
  const [editing, setEditing] = useState<string | null>(null) // memory id, or 'new'
  const list = memories.data ?? []

  return (
    <section aria-labelledby="journal-title" className="mt-14">
      <div className="flex items-end justify-between gap-3 border-b border-line pb-3">
        <h2 id="journal-title" className="font-display text-2xl">
          Journal {list.length > 0 && <span className="font-sans text-sm text-muted tabular-nums">{list.length}</span>}
        </h2>
        {editing !== 'new' && (
          <button type="button" onClick={() => setEditing('new')} className={primary}>New memory</button>
        )}
      </div>

      <div className="mt-6 space-y-4">
        {editing === 'new' && <MemoryForm onDone={() => setEditing(null)} />}
        {memories.isPending ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : memories.isError ? (
          <p role="alert" className="text-sm text-wishlist">Couldn't load memories.</p>
        ) : list.length === 0 && editing !== 'new' ? (
          <p className="text-sm text-muted">No memories yet. Write down a moment, with or without photos.</p>
        ) : (
          list.map((m) => (editing === m.id ? <MemoryForm key={m.id} memory={m} onDone={() => setEditing(null)} /> : <MemoryCard key={m.id} memory={m} onEdit={() => setEditing(m.id)} />))
        )}
      </div>
    </section>
  )
}

function MemoryCard({ memory: m, onEdit }: { memory: Memory; onEdit: () => void }) {
  const place = useDestinations().data?.find((d) => d.id === m.destinationId)
  const photos = (usePhotos().data ?? []).filter((p) => m.photoIds.includes(p.id))
  const del = useDeleteMemory()
  const [confirm, setConfirm] = useState(false)
  const [open, setOpen] = useState<string | null>(null)

  return (
    <article className="rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)] md:p-6">
      <p className="text-xs text-muted">
        {m.date ? formatVisitDate(m.date, 'day') : 'No date'}
        {place && (
          <>
            {' · '}
            <Link to={`/places/${place.id}`} className="rounded outline-none hover:text-text hover:underline focus-visible:ring-2 focus-visible:ring-visited">{place.name}</Link>
          </>
        )}
      </p>
      {m.title && <h3 className="mt-1.5 font-display text-xl leading-snug">{m.title}</h3>}
      {m.body && <p className="mt-2 max-w-prose whitespace-pre-line text-sm leading-relaxed text-text/90">{m.body}</p>}
      {photos.length > 0 && (
        <div className="mt-4">
          <PhotoGrid photos={photos} onOpen={setOpen} size="small" />
        </div>
      )}
      {open && <Lightbox ids={photos.map((p) => p.id)} startId={open} onClose={() => setOpen(null)} />}

      <div className="mt-4 flex flex-wrap items-center gap-1">
        {confirm ? (
          <div role="group" aria-label="Confirm delete" className="flex flex-wrap items-center gap-2">
            <span className="text-sm">Delete this memory? Its photos stay.</span>
            <button type="button" autoFocus disabled={del.isPending} onClick={() => del.mutate(m.id)} className={danger}>Delete</button>
            <button type="button" onClick={() => setConfirm(false)} className={secondary}>Cancel</button>
          </div>
        ) : (
          <>
            <button type="button" onClick={onEdit} className={`${quiet} -ml-3.5`}>Edit</button>
            <button type="button" onClick={() => setConfirm(true)} className={quiet}>Delete</button>
          </>
        )}
      </div>
      {del.error && <p role="alert" className="mt-2 text-sm text-wishlist">Couldn't delete: {del.error.message}</p>}
    </article>
  )
}
