import { useState, type FormEvent } from 'react'
import { field, primaryBtn, secondaryBtn } from '../destinations/ui'
import { priorityLabel, type Priority } from './priority'
import { useSaveWish } from './queries'

interface Props {
  destinationId: string
  priority: Priority
  reason: string | null
  onDone?: () => void // shown as Cancel when given
}

/** Priority and reason for one wishlisted place. Saving creates the entry if the place has none. */
export default function WishForm({ destinationId, priority: p0, reason: r0, onDone }: Props) {
  const save = useSaveWish()
  const [priority, setPriority] = useState<Priority>(p0)
  const [reason, setReason] = useState(r0 ?? '')
  const [saved, setSaved] = useState(false)
  const idp = `priority-${destinationId}`
  const idr = `reason-${destinationId}`

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate({ destinationId, priority, reason }, { onSuccess: () => (onDone ? onDone() : setSaved(true)) })
  }

  return (
    <form onSubmit={submit} onChange={() => setSaved(false)} className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <label htmlFor={idp} className="text-sm">
          <span className="block text-xs text-muted">Priority</span>
          <select
            id={idp}
            value={priority ?? ''}
            onChange={(e) => setPriority(e.target.value ? (Number(e.target.value) as Priority) : null)}
            className={`${field} mt-1.5`}
          >
            {([1, 2, 3, null] as Priority[]).map((v) => (
              <option key={v ?? 'unset'} value={v ?? ''}>{priorityLabel(v)}</option>
            ))}
          </select>
        </label>
        <label htmlFor={idr} className="min-w-48 flex-1 text-sm">
          <span className="block text-xs text-muted">Why you want to go (optional)</span>
          <input id={idr} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className={`${field} mt-1.5 w-full`} />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button type="submit" disabled={save.isPending} className={primaryBtn}>Save</button>
        {onDone && <button type="button" onClick={onDone} className={secondaryBtn}>Cancel</button>}
        <span aria-live="polite" className="text-xs text-muted">{saved && 'Saved'}</span>
      </div>
      {save.isError && <p role="alert" className="rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't save: {save.error.message}</p>}
    </form>
  )
}
