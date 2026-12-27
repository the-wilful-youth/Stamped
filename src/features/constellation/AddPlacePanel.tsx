import { useEffect, useRef, useState } from 'react'
import type { PlaceSuggestion } from '../../lib/geocode'
import { useAddPlace } from './queries'

export default function AddPlacePanel({ place, onClose, onSaved }: { place: PlaceSuggestion; onClose: () => void; onSaved: (id: string) => void }) {
  const ref = useRef<HTMLElement>(null)
  const add = useAddPlace()
  const [date, setDate] = useState('')
  const [today] = useState(() => new Date().toLocaleDateString('en-CA')) // YYYY-MM-DD in local time

  useEffect(() => ref.current?.focus(), [place.osmRef])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const save = (status: 'visited' | 'wishlist') =>
    add.mutate({ place, status, date: status === 'visited' && date ? date : null }, { onSuccess: onSaved })

  const btn = 'rounded px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60'
  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-labelledby="add-title"
      className="absolute inset-x-0 bottom-0 z-20 rounded-t-xl bg-surface p-5 shadow-2xl outline-none focus-visible:ring-2 focus-visible:ring-visited md:inset-x-auto md:inset-y-0 md:right-0 md:w-80 md:rounded-none"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="add-title" className="text-lg font-semibold">{place.name}</h2>
        <button type="button" onClick={onClose} aria-label="Cancel adding" className="-m-1 rounded px-2 py-1 text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
          ✕
        </button>
      </div>
      {place.context && <p className="mt-1 text-sm text-muted">{place.context}</p>}

      <label className="mt-5 block text-sm">
        <span className="text-muted">When did you go? (optional)</span>
        <input
          type="date"
          max={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="mt-1 block w-full rounded bg-elevated px-3 py-2 text-text outline-none [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-visited"
        />
      </label>

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" disabled={add.isPending} onClick={() => save('visited')} className={`${btn} bg-visited font-medium text-bg`}>
          I've been here
        </button>
        <button type="button" disabled={add.isPending} onClick={() => save('wishlist')} className={`${btn} bg-elevated text-text`}>
          Want to go
        </button>
      </div>
      {add.isError && (
        <p role="alert" className="mt-3 text-sm text-wishlist">
          Couldn't save: {add.error.message}
        </p>
      )}
    </aside>
  )
}
