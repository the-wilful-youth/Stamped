import { useQuery } from '@tanstack/react-query'
import type { DatePrecision } from '../../domain/dates'
import { computeStats, type FollowedList, type Stats } from '../../domain/stats'
import type { DestinationStatus } from '../../domain/types'
import { supabase } from '../../lib/supabase'
import { fetchAll } from '../../lib/fetchAll'
import { visitedIndianStates, type IndiaState } from '../../domain/indiaStates'
import { highestVisited, type Highest } from '../../domain/travelStats'

async function count(table: string) {
  const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true })
  if (error) throw error
  return count ?? 0
}

export type StatsData = Stats & { photos: number; memories: number; highest: Highest | null; states: IndiaState[] }

// Computed in the browser from the user's rows (pure, unit-tested in domain/stats.ts) rather than SQL views:
// the rows are small, RLS already scopes them, and no extra migration or view grants are needed.
export function useStats() {
  return useQuery({
    queryKey: ['stats'],
    queryFn: async (): Promise<StatsData> => {
      const [dests, visits, follows, photos, memories] = await Promise.all([
        fetchAll('destination_status', 'id, region, country_code, status, place_id', 'id'),
        fetchAll('visits', 'id, destination_id, start_date, date_precision', 'id'),
        fetchAll('collection_follows', 'collection_id, collections(id, name, collection_places(place_id))', 'collection_id'),
        count('photos'),
        count('memories'),
      ])
      // Contested sites count as the location the user chose (Hot Lists → "Counts as"). Before migration 0010
      // the table doesn't exist; then nobody has a choice.
      const picks = await supabase.from('site_choices').select('place_id, chosen_id')
      if (picks.error && picks.error.code !== 'PGRST205') throw picks.error
      const chosen = new Map((picks.data ?? []).map((r) => [r.place_id as string, r.chosen_id as string]))
      const lists: FollowedList[] = follows.map((f) => {
        const c = f.collections as { id: string; name: string; collection_places: { place_id: string }[] }
        return { id: c.id, name: c.name, placeIds: c.collection_places.map((p) => chosen.get(p.place_id) ?? p.place_id) }
      })
      const stats = computeStats(
        dests.map((r) => ({ id: r.id as string, region: r.region as string | null, countryCode: r.country_code as string, status: r.status as DestinationStatus, placeId: r.place_id as string | null })),
        visits.map((r) => ({ destinationId: r.destination_id as string, startDate: r.start_date as string | null, precision: r.date_precision as DatePrecision })),
        lists.sort((a, b) => a.name.localeCompare(b.name)),
      )
      // Catalogue elevations (migration 0026). Before it, the column is missing (42703): no highest place.
      const elev = await supabase.from('places').select('id, name, elevation_m').not('elevation_m', 'is', null)
      if (elev.error && elev.error.code !== '42703') throw elev.error
      const highest = highestVisited(
        dests.map((r) => ({ status: r.status as string, placeId: r.place_id as string | null })),
        (elev.data ?? []).map((p) => ({ id: p.id as string, name: p.name as string, elevationM: p.elevation_m as number })),
      )
      const states = visitedIndianStates(dests.map((r) => ({ region: r.region as string | null, countryCode: r.country_code as string, status: r.status as string })))
      return { ...stats, photos, memories, highest, states }
    },
  })
}
