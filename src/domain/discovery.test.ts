import { describe, expect, it } from 'vitest'
import { circuitNudges, nearbyUnvisitedCatalog, type DiscoveryList } from './discovery'
import type { LinkedDestination } from './progress'

const p = (id: string, name: string, lat: number, lon: number, region = 'Uttarakhand') => ({
  id,
  name,
  region,
  countryCode: 'IN',
  lat,
  lon,
})

const d = (placeId: string, status: LinkedDestination['status'] = 'visited'): LinkedDestination => ({
  id: `dest-${placeId}`,
  name: placeId,
  lat: 0,
  lon: 0,
  placeId,
  status,
})

const lists: DiscoveryList[] = [
  {
    id: 'l1',
    slug: 'panch-kedar',
    name: 'Panch Kedar',
    kind: 'sacred',
    places: [p('kedarnath', 'Kedarnath', 30.7352, 79.0669), p('tungnath', 'Tungnath', 30.4883, 79.2167), p('kalpeshwar', 'Kalpeshwar', 30.5504, 79.4491)],
  },
  {
    id: 'l2',
    slug: 'char-dham',
    name: 'Char Dham',
    kind: 'sacred',
    places: [p('badrinath', 'Badrinath', 30.7447, 79.4912), p('dwarka', 'Dwarka', 22.2378, 68.9675, 'Gujarat')],
  },
  {
    id: 'l3',
    slug: 'completed',
    name: 'Done List',
    kind: 'other',
    places: [p('kedarnath', 'Kedarnath', 30.7352, 79.0669)],
  },
  {
    id: 'l4',
    slug: 'unstarted',
    name: 'Unstarted',
    kind: 'other',
    places: [p('somnath', 'Somnath', 20.888, 70.4014, 'Gujarat')],
  },
]

describe('circuitNudges', () => {
  it('returns only partially visited lists sorted by fewest remaining stops', () => {
    const out = circuitNudges(lists, [d('kedarnath'), d('tungnath'), d('badrinath')])
    expect(out.map((n) => n.slug)).toEqual(['panch-kedar', 'char-dham'])
    expect(out[0].remainingCount).toBe(1)
    expect(out[0].nextStops[0].id).toBe('kalpeshwar')
  })

  it('excludes completed and unstarted lists', () => {
    const out = circuitNudges(lists, [d('kedarnath')])
    expect(out.some((n) => n.slug === 'completed')).toBe(false)
    expect(out.some((n) => n.slug === 'unstarted')).toBe(false)
  })
})

describe('nearbyUnvisitedCatalog', () => {
  it('finds unvisited sites within maxKm, deduplicates across lists, and sorts nearest first', () => {
    const origin = { lat: 30.7352, lon: 79.0669, placeId: 'kedarnath' } // Kedarnath
    const out = nearbyUnvisitedCatalog(origin, lists, [d('kedarnath')], { maxKm: 100 })
    expect(out.map((s) => s.id)).toEqual(['tungnath', 'badrinath', 'kalpeshwar'])
    expect(out[0].distanceKm).toBeGreaterThan(20)
    expect(out[0].distanceKm).toBeLessThan(40)
  })

  it('excludes already visited places and places outside the radius', () => {
    const origin = { lat: 30.7352, lon: 79.0669 }
    const out = nearbyUnvisitedCatalog(origin, lists, [d('kedarnath'), d('tungnath')], { maxKm: 100 })
    expect(out.some((s) => s.id === 'kedarnath')).toBe(false)
    expect(out.some((s) => s.id === 'tungnath')).toBe(false)
    expect(out.some((s) => s.id === 'dwarka')).toBe(false)
  })
})
