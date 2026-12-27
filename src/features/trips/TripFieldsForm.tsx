import { useState, type FormEvent } from 'react'
import { field, primaryBtn } from './ui'
import { tripStatusLabel, type TripFields, type TripStatus } from './queries'

/** Name, status, dates (and notes when editing). Checks end ≥ start before saving, as the database does. */
export default function TripFieldsForm({ initial, withNotes, submitLabel, busy, onSubmit }: {
  initial: TripFields
  withNotes?: boolean
  submitLabel: string
  busy: boolean
  onSubmit: (f: TripFields) => void
}) {
  const [f, setF] = useState(initial)
  const set = (patch: Partial<TripFields>) => setF({ ...f, ...patch })
  const badRange = !!f.startDate && !!f.endDate && f.endDate < f.startDate

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!badRange && f.name.trim()) onSubmit(f)
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm sm:col-span-2">
        <span className="block text-xs text-muted">Name</span>
        <input required maxLength={200} value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="Char Dham, autumn" className={`${field} mt-1.5 w-full`} />
      </label>
      <label className="text-sm">
        <span className="block text-xs text-muted">Status</span>
        <select value={f.status} onChange={(e) => set({ status: e.target.value as TripStatus })} className={`${field} mt-1.5 w-full`}>
          {(Object.keys(tripStatusLabel) as TripStatus[]).map((s) => <option key={s} value={s}>{tripStatusLabel[s]}</option>)}
        </select>
      </label>
      <div className="hidden sm:block" />
      <label className="text-sm">
        <span className="block text-xs text-muted">Start (optional)</span>
        <input type="date" value={f.startDate ?? ''} onChange={(e) => set({ startDate: e.target.value || null })} className={`${field} mt-1.5 w-full`} />
      </label>
      <label className="text-sm">
        <span className="block text-xs text-muted">End (optional)</span>
        <input type="date" min={f.startDate ?? undefined} value={f.endDate ?? ''} aria-invalid={badRange} aria-describedby={badRange ? 'range-error' : undefined} onChange={(e) => set({ endDate: e.target.value || null })} className={`${field} mt-1.5 w-full`} />
      </label>
      {badRange && <p id="range-error" role="alert" className="text-sm text-wishlist sm:col-span-2">The end date can't be before the start date.</p>}
      {withNotes && (
        <label className="text-sm sm:col-span-2">
          <span className="block text-xs text-muted">Notes (optional)</span>
          <textarea rows={3} maxLength={2000} value={f.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} className={`${field} mt-1.5 w-full resize-y`} />
        </label>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={busy || badRange || !f.name.trim()} className={primaryBtn}>{submitLabel}</button>
      </div>
    </form>
  )
}
