import { describe, expect, it, test } from 'vitest'
import { applyChoices, distanceKm, listProgress, nearbyUnlinked, nearestWithin, type LinkedDestination, type ListPlace } from './progress'

const kedarnath: ListPlace = { id: 'kedarnath', name: 'Kedarnath', lat: 30.7352, lon: 79.0669 }
const badrinath: ListPlace = { id: 'badrinath', name: 'Badrinath', lat: 30.7447, lon: 79.4912 }
const gangotri: ListPlace = { id: 'gangotri', name: 'Gangotri', lat: 30.9944, lon: 78.9411 }
const yamunotri: ListPlace = { id: 'yamunotri', name: 'Yamunotri', lat: 31.0, lon: 78.4629 }
const tungnath: ListPlace = { id: 'tungnath', name: 'Tungnath', lat: 30.4883, lon: 79.2167 }

const chotaCharDham = [yamunotri, gangotri, kedarnath, badrinath]
const panchKedar = [kedarnath, tungnath]

const dest = (id: string, placeId: string | null, status: LinkedDestination['status'], lat = 0, lon = 0): LinkedDestination => ({ id, name: id, lat, lon, placeId, status })
const ids = (xs: ListPlace[]) => xs.map((x) => x.id)

test('a site in two collections counts toward both', () => {
  const mine = [dest('d1', 'kedarnath', 'visited')]
  expect(ids(listProgress(chotaCharDham, mine).visited)).toEqual(['kedarnath'])
  expect(ids(listProgress(panchKedar, mine).visited)).toEqual(['kedarnath'])
  expect(listProgress(panchKedar, mine).remaining.map((p) => p.id)).toEqual(['tungnath'])
})

test('planned and wishlist never count as visited', () => {
  const p = listProgress(chotaCharDham, [dest('d1', 'kedarnath', 'planned'), dest('d2', 'badrinath', 'wishlist'), dest('d3', 'gangotri', 'visited')])
  expect(ids(p.visited)).toEqual(['gangotri'])
  expect(ids(p.planned)).toEqual(['kedarnath'])
  expect(ids(p.wishlist)).toEqual(['badrinath'])
  expect(ids(p.remaining)).toEqual(['yamunotri', 'kedarnath', 'badrinath'])
  expect(p.total).toBe(4)
})

test('unlinked destinations and places outside the list are ignored', () => {
  const p = listProgress(panchKedar, [dest('d1', null, 'visited', 30.7352, 79.0669), dest('d2', 'badrinath', 'visited')])
  expect(p.visited).toEqual([])
  expect(p.remaining).toHaveLength(2)
})

test('distance is roughly right', () => {
  expect(distanceKm(kedarnath, badrinath)).toBeGreaterThan(40)
  expect(distanceKm(kedarnath, badrinath)).toBeLessThan(42)
})

test('nearby suggestion: only unlinked, within 2 km, nearest wins', () => {
  const far = dest('far', null, 'visited', 30.76, 79.0669) // ~2.8 km north
  const near = dest('near', null, 'visited', 30.7360, 79.0669) // ~90 m
  const linked = dest('linked', 'badrinath', 'visited', 30.7352, 79.0669)
  expect(nearbyUnlinked(kedarnath, [far, linked])).toBeNull()
  expect(nearbyUnlinked(kedarnath, [far, near, linked])?.id).toBe('near')
})

describe('applyChoices', () => {
  const site = (id: string) => ({ id, name: id, lat: 0, lon: 0 })
  const deoghar = site('deoghar')
  const somnath = site('somnath')
  const parli = { ...site('parli'), alternativeOf: 'deoghar' }
  const aundha = { ...site('aundha'), alternativeOf: 'dwarka' }

  it('keeps the listed site without a choice, and offers its alternatives', () => {
    const [d, s] = applyChoices([deoghar, somnath], [parli, aundha], new Map())
    expect(d.place).toBe(deoghar)
    expect(d.options.map((o) => o.id)).toEqual(['deoghar', 'parli'])
    expect(s.options).toEqual([somnath]) // nothing to choose
  })

  it("counts the chosen alternative's visit, not the listed site's", () => {
    const sites = applyChoices([deoghar, somnath], [parli], new Map([['deoghar', 'parli']]))
    const p = listProgress(sites.map((s) => s.place), [
      { id: 'd1', name: 'Parli', lat: 0, lon: 0, placeId: 'parli', status: 'visited' },
      { id: 'd2', name: 'Deoghar', lat: 0, lon: 0, placeId: 'deoghar', status: 'visited' },
    ])
    expect(p.visited.map((x) => x.id)).toEqual(['parli'])
    expect(p.total).toBe(2) // choosing never changes the list's size
  })

  it("ignores a choice that isn't one of that site's alternatives", () => {
    const [d] = applyChoices([deoghar], [parli, aundha], new Map([['deoghar', 'aundha']]))
    expect(d.place).toBe(deoghar)
  })
})

describe('nearestWithin', () => {
  const sites = [{ id: 'a', lat: 30.7352, lon: 79.0669 }, { id: 'b', lat: 30.74, lon: 79.07 }]
  it('picks the closest site inside the radius', () => {
    expect(nearestWithin({ lat: 30.7353, lon: 79.0668 }, sites, 1)?.id).toBe('a')
  })
  it('returns null when nothing is inside the radius', () => {
    expect(nearestWithin({ lat: 30.8, lon: 79.0669 }, sites, 1)).toBeNull()
  })
})
