import { describe, expect, it } from 'vitest'
import { distanceKm } from './progress'
import { onTheWay, routeKm, segmentDistance } from './ontheway'

// Two legs along the equator-ish: A(20,78) → B(20,80) → C(22,80). 1° of latitude ≈ 111 km.
const A = { id: 'a', lat: 20, lon: 78 }
const B = { id: 'b', lat: 20, lon: 80 }
const C = { id: 'c', lat: 22, lon: 80 }

describe('segmentDistance', () => {
  it('measures perpendicular distance near the middle of a leg', () => {
    const { km, t } = segmentDistance({ lat: 20.1, lon: 79 }, A, B)
    expect(km).toBeCloseTo(11.1, 0)
    expect(t).toBeCloseTo(0.5, 2)
  })

  it('uses the endpoint distance past the end of a leg', () => {
    const p = { lat: 20, lon: 80.2 }
    const { km, t } = segmentDistance(p, A, B)
    expect(t).toBe(1)
    expect(km).toBeCloseTo(distanceKm(p, B), 0)
  })

  it('handles a zero-length leg', () => {
    expect(segmentDistance({ lat: 20.1, lon: 78 }, A, A).km).toBeCloseTo(11.1, 0)
  })
})

describe('onTheWay', () => {
  it('needs two stops', () => {
    expect(onTheWay([A], [{ id: 'x', lat: 20, lon: 78.1 }])).toEqual([])
  })

  it('keeps places within maxKm, drops far ones and existing stops (by id or same site)', () => {
    const near = { id: 'near', lat: 20.1, lon: 79 }
    const far = { id: 'far', lat: 21, lon: 79 }
    const sameSite = { id: 'catalog-b', lat: 20.0005, lon: 80 }
    const res = onTheWay([A, B, C], [near, far, sameSite, { ...B }])
    expect(res.map((r) => r.id)).toEqual(['near'])
    expect(res[0].leg).toBe(0)
    expect(res[0].km).toBeCloseTo(11.1, 0)
  })

  it('sorts by leg, then position along the leg', () => {
    const late0 = { id: 'late0', lat: 20.05, lon: 79.8 }
    const early0 = { id: 'early0', lat: 20.05, lon: 78.3 }
    const leg1 = { id: 'leg1', lat: 21, lon: 80.1 }
    expect(onTheWay([A, B, C], [leg1, late0, early0]).map((r) => [r.id, r.leg])).toEqual([['early0', 0], ['late0', 0], ['leg1', 1]])
  })

  it('assigns a place to its nearest leg', () => {
    const p = { id: 'p', lat: 20.2, lon: 79.9 } // ~10 km from leg 1, ~22 km from leg 0
    expect(onTheWay([A, B, C], [p])[0].leg).toBe(1)
  })
})

describe('routeKm', () => {
  it('sums the legs', () => {
    expect(routeKm([A, B, C])).toBeCloseTo(distanceKm(A, B) + distanceKm(B, C), 6)
    expect(routeKm([A])).toBe(0)
  })
})
