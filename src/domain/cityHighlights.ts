import type { LinkedDestination } from './progress'

export interface CityCatalogPlace {
  id: string
  name: string
  city: string | null
  region: string | null
  countryCode: string
}

export interface CityCatalogList<P extends CityCatalogPlace = CityCatalogPlace> {
  slug: string
  name: string
  places: P[]
}

export interface CityHighlightItem {
  id: string
  name: string
  region: string | null
  countryCode: string
  visited: boolean
  lists: { slug: string; name: string }[]
}

export interface CityHighlightSummary {
  city: string
  items: CityHighlightItem[]
  visitedCount: number
  total: number
  complete: boolean
}

const norm = (s: string) => s.trim().toLowerCase()

/**
 * Finds curated Hot List highlights sharing a city (using the places.city column from migration 0036).
 * Matches either the destination's own linked catalogue place's city, or the destination's name
 * (e.g. when a user searches "Varanasi" or "Jaipur"). Returns null if fewer than 2 highlights exist.
 */
export function cityHighlights<P extends CityCatalogPlace>(
  origin: { name: string; destinationId?: string | null },
  lists: CityCatalogList<P>[],
  destinations: LinkedDestination[],
): CityHighlightSummary | null {
  const visitedPlaceIds = new Set(destinations.filter((d) => d.status === 'visited' && d.placeId).map((d) => d.placeId!))
  const linkedPlaceId = origin.destinationId ? destinations.find((d) => d.id === origin.destinationId)?.placeId ?? null : null

  let targetCity: string | null = null
  if (linkedPlaceId) {
    for (const list of lists) {
      const hit = list.places.find((p) => p.id === linkedPlaceId)
      if (hit?.city) {
        targetCity = hit.city
        break
      }
    }
  }
  const targetNorm = norm(targetCity ?? origin.name)
  if (!targetNorm) return null

  const byId = new Map<string, CityHighlightItem>()
  let displayCity = targetCity ?? origin.name.trim()

  for (const list of lists) {
    for (const p of list.places) {
      if (!p.city || norm(p.city) !== targetNorm) continue
      displayCity = p.city
      const existing = byId.get(p.id)
      if (existing) {
        if (!existing.lists.some((l) => l.slug === list.slug)) existing.lists.push({ slug: list.slug, name: list.name })
        continue
      }
      byId.set(p.id, {
        id: p.id,
        name: p.name,
        region: p.region,
        countryCode: p.countryCode,
        visited: visitedPlaceIds.has(p.id),
        lists: [{ slug: list.slug, name: list.name }],
      })
    }
  }

  const items = [...byId.values()].sort((a, b) => Number(a.visited) - Number(b.visited) || a.name.localeCompare(b.name))
  if (items.length < 2) return null

  const visitedCount = items.filter((i) => i.visited).length
  return {
    city: displayCity,
    items,
    visitedCount,
    total: items.length,
    complete: visitedCount === items.length,
  }
}
