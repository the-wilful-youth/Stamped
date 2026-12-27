import { describe, expect, it } from 'vitest'
import { extremes, journeyKm, longestMonthStreak } from './travelStats'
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
