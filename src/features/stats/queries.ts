import { useQuery } from '@tanstack/react-query'
import type { DatePrecision } from '../../domain/dates'
import { computeStats, type FollowedList, type Stats } from '../../domain/stats'
import type { DestinationStatus } from '../../domain/types'
import { supabase } from '../../lib/supabase'

const PAGE = 1000 // PostgREST's default max rows per request

/** Every row the caller can see (RLS limits it to their own), paged past the 1,000-row cap. */
export async function fetchAll(table: string, columns = '*', signal?: AbortSignal): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = []
  for (let from = 0; ; from += PAGE) {
    let q = supabase.from(table).select(columns).range(from, from + PAGE - 1)
    if (signal) q = q.abortSignal(signal)
    const { data, error } = await q
    if (error) throw error
    rows.push(...(data as unknown as Record<string, unknown>[]))
    if (data.length < PAGE) return rows
  }
}

async function count(table: string) {
  const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true })
  if (error) throw error
  return count ?? 0
}

export type StatsData = Stats & { photos: number; memories: number }

// Computed in the browser from the user's rows (pure, unit-tested in domain/stats.ts) rather than SQL views:
// the rows are small, RLS already scopes them, and no extra migration or view grants are needed.
export function useStats() {
  return useQuery({
    queryKey: ['stats'],
    queryFn: async (): Promise<StatsData> => {
      const [dests, visits, follows, photos, memories] = await Promise.all([
        fetchAll('destination_status', 'id, region, country_code, status, place_id'),
        fetchAll('visits', 'destination_id, start_date, date_precision'),
        fetchAll('collection_follows', 'collections(id, name, collection_places(place_id))'),
        count('photos'),
        count('memories'),
      ])
      const lists: FollowedList[] = follows.map((f) => {
        const c = f.collections as { id: string; name: string; collection_places: { place_id: string }[] }
        return { id: c.id, name: c.name, placeIds: c.collection_places.map((p) => p.place_id) }
      })
      const stats = computeStats(
        dests.map((r) => ({ id: r.id as string, region: r.region as string | null, countryCode: r.country_code as string, status: r.status as DestinationStatus, placeId: r.place_id as string | null })),
        visits.map((r) => ({ destinationId: r.destination_id as string, startDate: r.start_date as string | null, precision: r.date_precision as DatePrecision })),
        lists.sort((a, b) => a.name.localeCompare(b.name)),
      )
      return { ...stats, photos, memories }
    },
  })
}
