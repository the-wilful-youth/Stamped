import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Priority } from './priority'

export interface WishEntry {
  destinationId: string
  priority: Priority
  reason: string | null
}

const toEntry = (r: Record<string, unknown>): WishEntry => ({
  destinationId: r.destination_id as string,
  priority: r.priority as Priority,
  reason: r.reason as string | null,
})

/** All wishlist entries; callers join them with useDestinations() for names and status. Keyed under 'destinations' so place writes refresh it. */
export function useWishEntries() {
  return useQuery({
    queryKey: ['destinations', 'wishlist'],
    queryFn: async () => {
      const { data, error } = await supabase.from('wishlist_entries').select('destination_id, priority, reason')
      if (error) throw error
      return data.map(toEntry)
    },
  })
}

/** Creates or updates the one wishlist entry per place (unique on user_id, destination_id). */
export function useSaveWish() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ destinationId, priority, reason }: WishEntry) => {
      const { error } = await supabase
        .from('wishlist_entries')
        .upsert({ destination_id: destinationId, priority, reason: reason?.trim() || null }, { onConflict: 'user_id,destination_id' })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['destinations'] }),
  })
}
