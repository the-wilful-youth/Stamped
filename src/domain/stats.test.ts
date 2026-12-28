import { expect, test } from 'vitest'
import { computeStats, type StatsDestination, type StatsVisit } from './stats'

const d = (id: string, status: StatsDestination['status'], countryCode = 'IN', region: string | null = null, placeId: string | null = null): StatsDestination =>
  ({ id, status, countryCode, region, placeId })
const v = (destinationId: string, startDate: string | null, precision: StatsVisit['precision'] = startDate ? 'day' : 'unknown'): StatsVisit =>
  ({ destinationId, startDate, precision })

test('empty input', () => {
  const s = computeStats([], [], [])
  expect(s).toMatchObject({ uniqueVisited: 0, totalVisits: 0, countries: 0, indianStates: 0, byYear: [], undated: 0, lists: [] })
})

test('unique destinations differ from total visits; years by precision; undated separate', () => {
  const s = computeStats(
    [d('a', 'visited', 'IN', 'Uttarakhand'), d('b', 'visited', 'IN', 'uttarakhand '), d('c', 'visited', 'NP')],
    [v('a', '2024-05-01'), v('a', '2025-01-01', 'year'), v('b', '2025-03-01', 'month'), v('c', null)],
    [],
  )
  expect(s.uniqueVisited).toBe(3)
  expect(s.totalVisits).toBe(4)
  expect(s.indianStates).toBe(1)
  expect(s.countries).toBe(2)
  expect(s.byYear).toEqual([{ year: 2025, visits: 2 }, { year: 2024, visits: 1 }])
  expect(s.undated).toBe(1)
  expect(s.byMonth).toEqual({ 2025: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0], 2024: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0] }) // year-only visit left out
})

test('planned and wishlist places never count as visited', () => {
  const s = computeStats(
    [d('p', 'planned', 'FR', null, 'kedarnath'), d('w', 'wishlist', 'JP', 'Kyoto', 'badrinath'), d('x', 'visited', 'IN', 'Uttarakhand', 'gangotri')],
    [v('p', '2026-01-01'), v('w', '2026-01-01'), v('x', '2020-01-01')], // stray visits on non-visited rows must be ignored too
    [{ id: 'char-dham', name: 'Char Dham', placeIds: ['kedarnath', 'badrinath', 'gangotri', 'yamunotri'] }],
  )
  expect(s).toMatchObject({ uniqueVisited: 1, totalVisits: 1, countries: 1, indianStates: 1, planned: 1, wishlist: 1 })
  expect(s.byYear).toEqual([{ year: 2020, visits: 1 }])
  expect(s.lists).toEqual([{ id: 'char-dham', name: 'Char Dham', visited: 1, total: 4 }])
})

test('Indian states count uses canonical names (aliases merge, unknown regions drop)', () => {
  const s = computeStats(
    [d('a', 'visited', 'IN', 'Orissa'), d('b', 'visited', 'IN', 'Odisha'), d('c', 'visited', 'IN', 'NCT of Delhi'), d('e', 'visited', 'IN', 'Somewhere')],
    [],
    [],
  )
  expect(s.indianStates).toBe(2)
})
