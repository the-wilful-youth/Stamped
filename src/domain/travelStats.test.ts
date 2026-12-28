import { describe, expect, it } from 'vitest'
import { extremes, furthestFrom, highestVisited, journeyKm, longestMonthStreak } from './travelStats'
import { distanceKm } from './progress'

describe('extremes', () => {
  it('picks each compass extreme', () => {
    const p = (name: string, lat: number, lon: number) => ({ name, lat, lon })
    const [leh, kanyakumari, kibithu, koteshwar] = [p('Leh', 34.16, 77.58), p('Kanyakumari', 8.08, 77.55), p('Kibithu', 28.28, 97.02), p('Koteshwar', 23.68, 68.53)]
    expect(extremes([leh, kanyakumari, kibithu, koteshwar])).toEqual({ north: leh, south: kanyakumari, east: kibithu, west: koteshwar })
  })
  it('is null with no places', () => expect(extremes([])).toBeNull())
})

describe('journeyKm', () => {
  it('sums consecutive stops within each trip, never across trips', () => {
    const a = { lat: 19, lon: 73 }
    const b = { lat: 18.5, lon: 73.9 }
    const c = { lat: 28.6, lon: 77.2 }
    expect(journeyKm([[a, b, a], [c], []])).toBeCloseTo(2 * distanceKm(a, b))
  })
})

describe('longestMonthStreak', () => {
  it('counts consecutive months across a year end, ignoring year-only and undated visits', () => {
    expect(
      longestMonthStreak([
        { startDate: '2024-11-03', precision: 'day' },
        { startDate: '2024-12-01', precision: 'month' },
        { startDate: '2024-12-20', precision: 'day' },
        { startDate: '2025-01-15', precision: 'day' },
        { startDate: '2025-02-01', precision: 'year' },
        { startDate: '2025-06-01', precision: 'day' },
        { startDate: null, precision: 'unknown' },
      ]),
    ).toEqual({ months: 3, from: '2024-11', to: '2025-01' })
  })
  it('is null with no month-placeable visits', () => expect(longestMonthStreak([{ startDate: '2020-01-01', precision: 'year' }])).toBeNull())
})

describe('highestVisited', () => {
  const places = [
    { id: 'k', name: 'Kedarnath', elevationM: 3583 },
    { id: 't', name: 'Tungnath', elevationM: 3680 },
  ]
  it('picks the highest visited catalogue place, ignoring planned and wishlist', () => {
    const d = [
      { status: 'visited', placeId: 'k' },
      { status: 'wishlist', placeId: 't' },
      { status: 'visited', placeId: null },
    ]
    expect(highestVisited(d, places)).toEqual({ name: 'Kedarnath', elevationM: 3583 })
    expect(highestVisited([...d, { status: 'visited', placeId: 't' }], places)).toEqual({ name: 'Tungnath', elevationM: 3680 })
  })
  it('is null when no visited place has an elevation', () => expect(highestVisited([{ status: 'visited', placeId: null }], places)).toBeNull())
})

describe('furthestFrom', () => {
  it('picks the place with the greatest straight-line distance from home', () => {
    const delhi = { lat: 28.61, lon: 77.21 }
    const agra = { name: 'Agra', lat: 27.18, lon: 78.01 }
    const chennai = { name: 'Chennai', lat: 13.08, lon: 80.27 }
    expect(furthestFrom(delhi, [agra, chennai])).toEqual({ place: chennai, km: distanceKm(delhi, chennai) })
  })
  it('is null with no places', () => expect(furthestFrom({ lat: 0, lon: 0 }, [])).toBeNull())
})
