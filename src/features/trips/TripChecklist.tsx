import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { field, primaryBtn } from '../destinations/ui'

interface ChecklistItem {
  id: string
  text: string
  done: boolean
  position: number
}

function useChecklist(tripId: string) {
  return useQuery({
    queryKey: ['trip-checklist', tripId],
    queryFn: async (): Promise<ChecklistItem[]> => {
      const { data, error } = await supabase
        .from('trip_checklist_items')
        .select('id, text, done, position')
        .eq('trip_id', tripId)
        .order('position')
        .order('created_at')
      if (error) throw error
      return data
    },
  })
}

export default function TripChecklist({ tripId }: { tripId: string }) {
  const qc = useQueryClient()
  const items = useChecklist(tripId)
  const [text, setText] = useState('')
  const invalidate = () => qc.invalidateQueries({ queryKey: ['trip-checklist', tripId] })

  const add = useMutation({
    mutationFn: async (label: string) => {
      const nextPos = (items.data?.length ?? 0)
      const { error } = await supabase.from('trip_checklist_items').insert({ trip_id: tripId, text: label.trim(), position: nextPos })
      if (error) throw error
    },
    onSuccess: () => {
      setText('')
      void invalidate()
    },
  })

  const toggle = useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const { error } = await supabase.from('trip_checklist_items').update({ done }).eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('trip_checklist_items').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: invalidate,
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim()) add.mutate(text)
  }

  const list = items.data ?? []
  const doneCount = list.filter((i) => i.done).length
  const failed = add.error ?? toggle.error ?? remove.error

  return (
    <div className="mt-3 rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
      {list.length > 0 && (
        <p className="mb-3 text-xs text-muted tabular-nums">
          {doneCount} of {list.length} packed / done
        </p>
      )}
      {items.isPending ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : items.isError ? (
        <p role="alert" className="text-sm text-wishlist">Couldn't load checklist.</p>
      ) : list.length > 0 ? (
        <ul className="space-y-1.5">
          {list.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 rounded-lg bg-elevated px-3 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)]">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={i.done}
                  onChange={() => toggle.mutate({ id: i.id, done: !i.done })}
                  className="size-4 accent-visited"
                />
                <span className={`min-w-0 break-words ${i.done ? 'text-muted line-through' : 'text-text'}`}>{i.text}</span>
              </label>
              <button
                type="button"
                aria-label={`Remove ${i.text}`}
                onClick={() => remove.mutate(i.id)}
                className="grid size-6 shrink-0 place-items-center rounded-full text-xs text-muted outline-none hover:bg-white/[0.08] hover:text-text focus-visible:ring-2 focus-visible:ring-visited"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">No checklist items yet. Track permits, bookings, or packing items here.</p>
      )}

      <form onSubmit={submit} className="mt-4 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor={`check-${tripId}`}>Add checklist item</label>
        <input
          id={`check-${tripId}`}
          maxLength={200}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add item (e.g. Permits, rain jacket)…"
          className={`${field} min-w-0 flex-1`}
        />
        <button type="submit" disabled={add.isPending || !text.trim()} className={primaryBtn}>Add</button>
      </form>
      {failed && <p role="alert" className="mt-2 text-sm text-wishlist">Couldn't update checklist: {failed.message}</p>}
    </div>
  )
}
