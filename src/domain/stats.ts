import type { DatePrecision } from './dates'
import type { DestinationStatus } from './types'
import { visitedIndianStates } from './indiaStates'

export interface StatsDestination {
  id: string
  region: string | null
  countryCode: string
  status: DestinationStatus
  placeId: string | null
}
export interface StatsVisit {
  destinationId: string
  startDate: string | null
  precision: DatePrecision
}
export interface FollowedList {
  id: string
  name: string
  placeIds: string[]
}
export interface Stats {
  uniqueVisited: number
  totalVisits: number
  indianStates: number
  countries: number
  wishlist: number
  planned: number
  byYear: { year: number; visits: number }[] // newest first
  byMonth: Record<number, number[]> // year → 12 counts (Jan..Dec); only day- or month-precise visits
  undated: number
  lists: { id: string; name: string; visited: number; total: number }[]
}

/** Pure: only destinations whose derived status is 'visited' count as visited; planned and wishlist never do. */
export function computeStats(destinations: StatsDestination[], visits: StatsVisit[], lists: FollowedList[]): Stats {
  const visited = destinations.filter((d) => d.status === 'visited')
  const visitedIds = new Set(visited.map((d) => d.id))
  // Visits of archived destinations drop out, like the destination itself does.
  const counted = visits.filter((v) => visitedIds.has(v.destinationId))
  const years = new Map<number, number>()
  const byMonth: Record<number, number[]> = {}
  let undated = 0
  for (const v of counted) {
    if (v.precision === 'unknown' || !v.startDate) undated++
    else {
      const y = Number(v.startDate.slice(0, 4))
      years.set(y, (years.get(y) ?? 0) + 1)
      if (v.precision !== 'year') (byMonth[y] ??= Array(12).fill(0))[Number(v.startDate.slice(5, 7)) - 1]++
    }
  }
  const visitedPlaces = new Set(visited.map((d) => d.placeId).filter(Boolean))
  return {
    uniqueVisited: visited.length,
    totalVisits: counted.length,
    indianStates: visitedIndianStates(visited).length,
    countries: new Set(visited.map((d) => d.countryCode)).size,
    wishlist: destinations.filter((d) => d.status === 'wishlist').length,
    planned: destinations.filter((d) => d.status === 'planned').length,
    byYear: [...years].map(([year, n]) => ({ year, visits: n })).sort((a, b) => b.year - a.year),
    byMonth,
    undated,
    lists: lists.map((l) => ({ id: l.id, name: l.name, total: l.placeIds.length, visited: l.placeIds.filter((p) => visitedPlaces.has(p)).length })),
  }
}
