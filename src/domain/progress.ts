import type { DestinationStatus } from './types'

export interface ListPlace {
  id: string
  name: string
  lat: number
  lon: number
}

/** A user's destination as far as progress cares: which catalogue place it's linked to, and its derived status. */
export interface LinkedDestination {
  id: string
  name: string
  lat: number
  lon: number
  placeId: string | null
  status: DestinationStatus
}

export interface ListProgress<P extends { id: string }> {
  visited: P[]
  planned: P[] // in an active trip, not yet visited
  wishlist: P[]
  remaining: P[] // planned + wishlist + not saved: everything not visited
  total: number
  statusOf: Map<string, DestinationStatus> // place id → status, only for places the user has saved
}

/** Progress through one list. Only a visit (status 'visited') counts; planned and wishlist never do. */
export function listProgress<P extends { id: string }>(places: P[], destinations: LinkedDestination[]): ListProgress<P> {
  const statusOf = new Map<string, DestinationStatus>()
  for (const d of destinations) if (d.placeId) statusOf.set(d.placeId, d.status)
  const by = (s: DestinationStatus) => places.filter((p) => statusOf.get(p.id) === s)
  return {
    visited: by('visited'),
    planned: by('planned'),
    wishlist: by('wishlist'),
    remaining: places.filter((p) => statusOf.get(p.id) !== 'visited'),
    total: places.length,
    statusOf,
  }
}

/** Great-circle distance in km (haversine). */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** The nearest place within maxKm of a point, if any. */
export function nearestWithin<P extends { lat: number; lon: number }>(point: { lat: number; lon: number }, places: P[], maxKm: number): P | null {
  let best: P | null = null
  let bestKm = maxKm
  for (const p of places) {
    const km = distanceKm(point, p)
    if (km <= bestKm) [best, bestKm] = [p, km]
  }
  return best
}

/** The nearest of the user's unlinked destinations within maxKm of a place, if any: a link suggestion, never applied automatically. */
export function nearbyUnlinked(place: ListPlace, destinations: LinkedDestination[], maxKm = 2): LinkedDestination | null {
  let best: LinkedDestination | null = null
  let bestKm = maxKm
  for (const d of destinations) {
    if (d.placeId) continue
    const km = distanceKm(place, d)
    if (km <= bestKm) [best, bestKm] = [d, km]
  }
  return best
}

/** One list entry after the user's choice: the place that counts, the site as listed, and what they can pick from. */
export interface ChosenSite<P> {
  place: P // counts toward progress and shows on the map: the listed site, or the alternative the user chose
  slot: P // the site as the list names it
  options: P[] // slot first, then its alternatives; one option = nothing to choose
}

/**
 * Swaps contested sites for the alternative each user chose (choices: listed place id → chosen place id).
 * A choice that isn't one of that site's alternatives is ignored, so stale or bad data falls back to the listed site.
 */
export function applyChoices<P extends { id: string }>(places: P[], alternatives: (P & { alternativeOf: string })[], choices: Map<string, string>): ChosenSite<P>[] {
  return places.map((slot) => {
    const options = [slot, ...alternatives.filter((a) => a.alternativeOf === slot.id)]
    const place = options.find((o) => o.id === choices.get(slot.id)) ?? slot
    return { place, slot, options }
  })
}
