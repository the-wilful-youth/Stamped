import { useState, type FormEvent } from 'react'
import { useDestinations } from '../constellation/queries'
import PhotoGrid from './PhotoGrid'
import { usePhotos, useSaveMemory, type Memory } from './queries'
import { field, primary, secondary } from './ui'

/** Create or edit. Title or text is required (same rule as the table); date, place and photos are optional. */
export default function MemoryForm({ memory, onDone }: { memory?: Memory; onDone: () => void }) {
  const places = useDestinations().data ?? []
  const photos = usePhotos().data ?? []
  const save = useSaveMemory()
  const [title, setTitle] = useState(memory?.title ?? '')
  const [body, setBody] = useState(memory?.body ?? '')
  const [date, setDate] = useState(memory?.date ?? '')
  const [destinationId, setDestinationId] = useState(memory?.destinationId ?? '')
  const [picked, setPicked] = useState(() => new Set(memory?.photoIds ?? []))
  const [today] = useState(() => new Date().toLocaleDateString('en-CA'))
  const empty = !title.trim() && !body.trim()

  const toggle = (id: string) =>
    setPicked((s) => {
      const next = new Set(s)
      if (!next.delete(id)) next.add(id)
      return next
    })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (empty) return
    save.mutate({ id: memory?.id, title, body, date, destinationId, photoIds: [...picked], previousPhotoIds: memory?.photoIds ?? [] }, { onSuccess: onDone })
  }

  const id = memory?.id ?? 'new'
  return (
    <form onSubmit={submit} aria-label={memory ? 'Edit memory' : 'New memory'} className="rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)] md:p-6">
      <label className="block text-sm">
        <span className="block text-xs text-muted">Title</span>
        <input autoFocus maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={`${field} mt-1.5 w-full font-display text-lg`} />
      </label>
      <label className="mt-4 block text-sm">
        <span className="block text-xs text-muted">What do you want to remember?</span>
        <textarea rows={5} maxLength={10000} value={body} onChange={(e) => setBody(e.target.value)} className={`${field} mt-1.5 w-full resize-y leading-relaxed`} />
      </label>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="block text-xs text-muted">Date (optional)</span>
          <input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={`${field} mt-1.5 w-full`} />
        </label>
        <label className="block text-sm">
          <span className="block text-xs text-muted">Place (optional)</span>
          <select value={destinationId} onChange={(e) => setDestinationId(e.target.value)} className={`${field} mt-1.5 w-full`}>
            <option value="">No place</option>
            {[...places].sort((a, b) => a.name.localeCompare(b.name)).map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
      </div>

      {photos.length > 0 && (
        <fieldset className="mt-5">
          <legend className="text-xs text-muted">
            Photos (optional){picked.size > 0 && <span className="tabular-nums"> · {picked.size} selected</span>}
          </legend>
          <div id={`pick-${id}`} className="mt-2 max-h-72 overflow-auto rounded-lg p-0.5">
            <PhotoGrid photos={photos} selected={picked} onOpen={toggle} size="small" />
          </div>
        </fieldset>
      )}

      {empty && <p className="mt-4 text-xs text-muted">Add a title or some text to save.</p>}
      {save.error && (
        <p role="alert" className="mt-4 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">
          Couldn't save: {save.error.message}
        </p>
      )}
      <div className="mt-5 flex gap-2">
        <button type="submit" disabled={empty || save.isPending} className={primary}>
          {memory ? 'Save changes' : 'Save memory'}
        </button>
        <button type="button" onClick={onDone} className={secondary}>Cancel</button>
      </div>
    </form>
  )
}
