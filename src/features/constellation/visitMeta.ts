import { useQuery } from '@tanstack/react-query'
import type { DatePrecision } from '../../domain/dates'
import { buildVisitMeta, tagCounts, type VisitRow } from '../../domain/filter'
import { fetchAll } from '../../lib/fetchAll'

/**
 * Every visit's tags and date, for the map's tag and year filters and Stats. Keyed under ['destinations'] so every
 * visit write (they all invalidate that prefix) refreshes it.
 */
export function useVisitMeta() {
  return useQuery({
    queryKey: ['destinations', 'visit-meta'],
    queryFn: async ({ signal }) => {
      const rows = (await fetchAll('visits', 'destination_id, start_date, date_precision, tags', 'id', signal)).map(
        (r): VisitRow => ({ destinationId: r.destination_id as string, startDate: r.start_date as string | null, precision: r.date_precision as DatePrecision, tags: r.tags as string[] }),
      )
      const meta = buildVisitMeta(rows)
      const years = [...meta.values()].flatMap((m) => (m.firstYear === null ? [] : [m.firstYear]))
      return { meta, tags: tagCounts(rows), minYear: years.length ? Math.min(...years) : null }
    },
  })
}
