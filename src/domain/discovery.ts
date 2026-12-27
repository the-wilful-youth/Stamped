import { distanceKm, listProgress, type LinkedDestination } from './progress'

export interface DiscoveryPlace {
  id: string
  name: string
  region: string | null
  countryCode: string
  lat: number
  lon: number
}

export interface DiscoveryList<P extends DiscoveryPlace = DiscoveryPlace> {
  id: string
  slug: string
  name: string
  kind: 'sacred' | 'other'
  places: P[]
}

export interface CircuitNudge {
  id: string
  slug: string
  name: string
  kind: 'sacred' | 'other'
  visited: number
  total: number
  remainingCount: number
  nextStops: { id: string; name: string; region: string | null }[]
}

/**
 * Hot Lists that the user has started (>= 1 visited) but not finished yet,
 * ordered by fewest remaining stops first so nearly-complete circuits surface on top.
 */
export function circuitNudges<P extends DiscoveryPlace>(
  lists: DiscoveryList<P>[],
  destinations: LinkedDestination[],
  limit = 3,
): CircuitNudge[] {
  const out: CircuitNudge[] = []
  for (const list of lists) {
    if (list.places.length === 0) continue
    const prog = listProgress(list.places, destinations)
    if (prog.visited.length === 0 || prog.remaining.length === 0) continue
    out.push({
      id: list.id,
      slug: list.slug,
      name: list.name,
      kind: list.kind,
      visited: prog.visited.length,
      total: prog.total,
      remainingCount: prog.remaining.length,
      nextStops: prog.remaining.slice(0, 2).map((p) => ({ id: p.id, name: p.name, region: p.region })),
    })
  }
  out.sort((a, b) => a.remainingCount - b.remainingCount || b.visited / b.total - a.visited / a.total || a.name.localeCompare(b.name))
  return out.slice(0, limit)
}

export interface NearbyCatalogSite {
  id: string
  name: string
  region: string | null
  countryCode: string
  distanceKm: number
  lists: { slug: string; name: string; kind: 'sacred' | 'other' }[]
}

/**
 * Unvisited Hot List sites within maxKm of a given point, deduplicated across overlapping lists
 * and sorted nearest-first.
 */
export function nearbyUnvisitedCatalog<P extends DiscoveryPlace>(
  origin: { lat: number; lon: number; placeId?: string | null },
  lists: DiscoveryList<P>[],
  destinations: LinkedDestination[],
  { maxKm = 100, limit = 5 }: { maxKm?: number; limit?: number } = {},
): NearbyCatalogSite[] {
  const visitedIds = new Set(destinations.filter((d) => d.status === 'visited' && d.placeId).map((d) => d.placeId!))
  const byPlace = new Map<string, NearbyCatalogSite>()

  for (const list of lists) {
    for (const p of list.places) {
      if (visitedIds.has(p.id)) continue
      if (origin.placeId && p.id === origin.placeId) continue
      const existing = byPlace.get(p.id)
      if (existing) {
        if (!existing.lists.some((l) => l.slug === list.slug)) {
          existing.lists.push({ slug: list.slug, name: list.name, kind: list.kind })
        }
        continue
      }
      const km = distanceKm(origin, p)
      // Skip the exact same spot (e.g. an unlinked duplicate pin standing on top of the shrine).
      if (km < 0.05 || km > maxKm) continue
      byPlace.set(p.id, {
        id: p.id,
        name: p.name,
        region: p.region,
        countryCode: p.countryCode,
        distanceKm: km,
        lists: [{ slug: list.slug, name: list.name, kind: list.kind }],
      })
    }
  }

  return [...byPlace.values()].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, limit)
}
