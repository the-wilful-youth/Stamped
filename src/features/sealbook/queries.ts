import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { formatVisitDate, type DatePrecision } from '../../domain/dates'
import { applyChoices } from '../../domain/progress'
import { fetchAll } from '../../lib/fetchAll'
import { useAlternatives, useCatalogLists, useFollows, useLinkedDestinations, useSiteChoices } from '../hotlists/queries'

export interface SealEntry {
  key: string
  place: { id: string; name: string } // the place that counts (the user's pick for contested sites)
  listName: string
  sacred: boolean
  visited: boolean
  date: string | null // first dated visit, formatted; null when undated or unvisited
}

export interface SealSection {
  id: string
  slug: string
  name: string
  entries: SealEntry[]
}

/** destination id → its earliest dated visit. Keyed under 'visits' so visit edits invalidate it. */
function useFirstVisits() {
  return useQuery({
    queryKey: ['visits', 'first-dates'],
    queryFn: async () => {
      const rows = await fetchAll('visits', 'destination_id, start_date, date_precision', 'id')
      const first = new Map<string, { date: string; precision: DatePrecision }>()
      for (const r of rows) {
        const date = r.start_date as string | null
        const precision = r.date_precision as DatePrecision
        if (!date || precision === 'unknown') continue
        const cur = first.get(r.destination_id as string)
        if (!cur || date < cur.date) first.set(r.destination_id as string, { date, precision })
      }
      return first
    },
  })
}

/** Followed Hot Lists in catalogue order, each site marked visited (with its first visit date) or not. */
export function useSealBook() {
  const lists = useCatalogLists()
  const follows = useFollows()
  const mine = useLinkedDestinations()
  const alternatives = useAlternatives()
  const choices = useSiteChoices()
  const visits = useFirstVisits()
  const all = [lists, follows, mine, alternatives, choices, visits]

  const sections = useMemo((): SealSection[] | undefined => {
    if (!lists.data || !follows.data || !mine.data || !alternatives.data || !choices.data || !visits.data) return undefined
    const visitedDest = new Map(mine.data.filter((d) => d.status === 'visited' && d.placeId).map((d) => [d.placeId!, d.id]))
    return lists.data
      .filter((l) => follows.data.has(l.id))
      .map((l) => ({
        id: l.id,
        slug: l.slug,
        name: l.name,
        entries: applyChoices(l.places, alternatives.data, choices.data).map(({ place, slot }) => {
          const destId = visitedDest.get(place.id)
          const first = destId ? visits.data.get(destId) : undefined
          return {
            key: `${l.id}:${slot.id}`,
            place: { id: place.id, name: place.name },
            listName: l.name,
            sacred: l.kind === 'sacred',
            visited: !!destId,
            date: first ? formatVisitDate(first.date, first.precision) : null,
          }
        }),
      }))
  }, [lists.data, follows.data, mine.data, alternatives.data, choices.data, visits.data])

  return { sections, isPending: all.some((q) => q.isPending), isError: all.some((q) => q.isError) }
}
