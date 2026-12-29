import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { formatVisitDate, type DatePrecision } from '../../domain/dates'
import { applyChoices, type LinkedDestination } from '../../domain/progress'
import { fetchAll } from '../../lib/fetchAll'
import { useAlternatives, useCatalogLists, useFollows, useLinkedDestinations, useSiteChoices, type Alternative, type CatalogPlace } from '../hotlists/queries'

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
    queryFn: async () => firstVisitDates(await fetchAll('visits', 'destination_id, start_date, date_precision', 'id')),
  })
}

/** destination id → its earliest dated visit; visits with no date (or an unknown one) don't count. */
export function firstVisitDates(rows: Record<string, unknown>[]) {
  const first = new Map<string, { date: string; precision: DatePrecision }>()
  for (const r of rows) {
    const date = r.start_date as string | null
    const precision = r.date_precision as DatePrecision
    if (!date || precision === 'unknown') continue
    const cur = first.get(r.destination_id as string)
    if (!cur || date < cur.date) first.set(r.destination_id as string, { date, precision })
  }
  return first
}

type CatalogList = { id: string; slug: string; name: string; kind: 'sacred' | 'other'; places: CatalogPlace[] }

/** Followed lists in catalogue order; each site counts as the user's pick for contested ones, visited or not, with its first date. */
export function buildSealSections(
  lists: CatalogList[],
  follows: Set<string>,
  mine: LinkedDestination[],
  alternatives: Alternative[],
  choices: Map<string, string>,
  firstVisits: Map<string, { date: string; precision: DatePrecision }>,
): SealSection[] {
  const visitedDest = new Map(mine.filter((d) => d.status === 'visited' && d.placeId).map((d) => [d.placeId!, d.id]))
  return lists
    .filter((l) => follows.has(l.id))
    .map((l) => ({
      id: l.id,
      slug: l.slug,
      name: l.name,
      entries: applyChoices(l.places, alternatives, choices).map(({ place, slot }) => {
        const destId = visitedDest.get(place.id)
        const first = destId ? firstVisits.get(destId) : undefined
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
    return buildSealSections(lists.data, follows.data, mine.data, alternatives.data, choices.data, visits.data)
  }, [lists.data, follows.data, mine.data, alternatives.data, choices.data, visits.data])

  return { sections, isPending: all.some((q) => q.isPending), isError: all.some((q) => q.isError) }
}
