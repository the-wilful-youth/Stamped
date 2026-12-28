import type { DatePrecision } from './dates'
import { distanceKm } from './progress'

interface Point {
  name: string
  lat: number
  lon: number
}

export interface Extremes<P extends Point> {
  north: P
  south: P
  east: P
  west: P
}

/** The northern-, southern-, eastern- and westernmost of the given places (pass visited ones only), or null if none. */
export function extremes<P extends Point>(places: P[]): Extremes<P> | null {
  if (!places.length) return null
  const pick = (better: (a: P, b: P) => boolean) => places.reduce((best, p) => (better(p, best) ? p : best))
  // shortcut: plain longitude, so a place at 179°E is "east" of one at 179°W; fine until someone's travels straddle the antimeridian.
  return { north: pick((a, b) => a.lat > b.lat), south: pick((a, b) => a.lat < b.lat), east: pick((a, b) => a.lon > b.lon), west: pick((a, b) => a.lon < b.lon) }
}

/** Sum of straight-line distances between consecutive stops, per trip (stops already in trip order). */
export function journeyKm(trips: { lat: number; lon: number }[][]): number {
  let km = 0
  for (const stops of trips) for (let i = 1; i < stops.length; i++) km += distanceKm(stops[i - 1], stops[i])
  return km
}

export interface Streak {
  months: number
  from: string // 'YYYY-MM'
  to: string
}

/**
 * Longest run of consecutive calendar months with at least one visit. Only day- or month-precision visits count:
 * a year-only date can't be placed in a month, and undated ones can't be placed at all.
 */
export function longestMonthStreak(visits: { startDate: string | null; precision: DatePrecision }[]): Streak | null {
  const idx = [
    ...new Set(
      visits.flatMap((v) => {
        if (!v.startDate || (v.precision !== 'day' && v.precision !== 'month')) return []
        const [y, m] = v.startDate.split('-').map(Number)
        return [y * 12 + m - 1]
      }),
    ),
  ].sort((a, b) => a - b)
  if (!idx.length) return null
  const ym = (i: number) => `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`
  let best = { start: idx[0], len: 1 }
  let start = idx[0]
  for (let i = 1; i < idx.length; i++) {
    if (idx[i] !== idx[i - 1] + 1) start = idx[i]
    const len = idx[i] - start + 1
    if (len > best.len) best = { start, len }
  }
  return { months: best.len, from: ym(best.start), to: ym(best.start + best.len - 1) }
}

export interface Highest {
  name: string
  elevationM: number
}

/** The highest visited place, from catalogue places with a known elevation (user-added places have none). */
export function highestVisited(destinations: { status: string; placeId: string | null }[], places: { id: string; name: string; elevationM: number }[]): Highest | null {
  const visited = new Set(destinations.filter((d) => d.status === 'visited').map((d) => d.placeId))
  return places.filter((p) => visited.has(p.id)).reduce<Highest | null>((best, p) => (!best || p.elevationM > best.elevationM ? { name: p.name, elevationM: p.elevationM } : best), null)
}

/** The given place (pass visited ones) furthest from home in straight-line km, or null if none. */
export function furthestFrom<P extends Point>(home: { lat: number; lon: number }, places: P[]): { place: P; km: number } | null {
  let best: { place: P; km: number } | null = null
  for (const p of places) {
    const km = distanceKm(home, p)
    if (!best || km > best.km) best = { place: p, km }
  }
  return best
}
