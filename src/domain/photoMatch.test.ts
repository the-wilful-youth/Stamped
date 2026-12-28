import { describe, expect, it } from 'vitest'
import { dateFits, matchPhoto, type MatchPlace } from './photoMatch'

// Noon local time, so the local date is the same in any TZ.
const at = (day: string) => new Date(`${day}T12:00:00`).toISOString()
const kedarnath = { lat: 30.7352, lon: 79.0669 }
const day = (startDate: string, endDate = startDate) => ({ startDate, endDate, precision: 'day' as const })

describe('dateFits', () => {
  it('day precision allows one day either side', () => {
    expect(dateFits(day('2026-05-10', '2026-05-12'), '2026-05-09')).toBe(true)
    expect(dateFits(day('2026-05-10', '2026-05-12'), '2026-05-13')).toBe(true)
    expect(dateFits(day('2026-05-10', '2026-05-12'), '2026-05-14')).toBe(false)
    expect(dateFits(day('2026-03-01'), '2026-02-28')).toBe(true) // across a month end
  })
  it('month and year precision compare only that much', () => {
    expect(dateFits({ startDate: '2026-05-01', endDate: '2026-05-01', precision: 'month' }, '2026-05-30')).toBe(true)
    expect(dateFits({ startDate: '2026-05-01', endDate: '2026-05-01', precision: 'month' }, '2026-06-01')).toBe(false)
    expect(dateFits({ startDate: '2026-01-01', endDate: null, precision: 'year' }, '2026-12-31')).toBe(true)
    expect(dateFits({ startDate: null, endDate: null, precision: 'unknown' }, '2026-12-31')).toBe(false)
  })
})

describe('matchPhoto', () => {
  const place = (id: string, dLat: number, visits: MatchPlace['visits']): MatchPlace => ({ id, lat: kedarnath.lat + dLat, lon: kedarnath.lon, visits })
  const photo = (takenAt: string | null) => ({ ...kedarnath, takenAt })

  it('null without GPS', () => {
    expect(matchPhoto({ lat: null, lon: null, takenAt: at('2026-05-10') }, [place('k', 0, [day('2026-05-10')])])).toBeNull()
  })
  it('matches the only nearby place whose visit fits the date', () => {
    expect(matchPhoto(photo(at('2026-05-10')), [place('k', 0, [day('2026-05-10')]), place('far', 1, [day('2026-05-10')])])).toBe('k')
  })
  it('date breaks a tie between two nearby places', () => {
    const places = [place('a', 0, [day('2026-05-10')]), place('b', 0.005, [day('2024-01-01')])]
    expect(matchPhoto(photo(at('2026-05-10')), places)).toBe('a')
  })
  it('null when two nearby places both fit, or neither does', () => {
    expect(matchPhoto(photo(at('2026-05-10')), [place('a', 0, [day('2026-05-10')]), place('b', 0.005, [day('2026-05-10')])])).toBeNull()
    expect(matchPhoto(photo(null), [place('a', 0, [day('2026-05-10')]), place('b', 0.005, [day('2026-05-10')])])).toBeNull()
  })
  it('lone nearby place: GPS alone is enough unless a dated visit contradicts the photo', () => {
    expect(matchPhoto(photo(null), [place('k', 0, [day('2020-01-01')])])).toBe('k')
    expect(matchPhoto(photo(at('2026-05-10')), [place('k', 0, [{ startDate: null, endDate: null, precision: 'unknown' }])])).toBe('k')
    expect(matchPhoto(photo(at('2026-05-10')), [place('k', 0, [day('2020-01-01')])])).toBeNull()
  })
  it('never matches places without visits, or beyond 2 km', () => {
    expect(matchPhoto(photo(at('2026-05-10')), [place('wish', 0, [])])).toBeNull()
    expect(matchPhoto(photo(at('2026-05-10')), [place('k', 0.03, [day('2026-05-10')])])).toBeNull() // ~3.3 km north
  })
})
