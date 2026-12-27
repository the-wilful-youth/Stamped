import { describe, expect, it } from 'vitest'
import { localDate, photosInTrip } from './tripPhotos'

// Instants built in the device's zone, so the tests hold in any TZ.
const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min).toISOString()
const photos = [
  { id: 'before', takenAt: at(2026, 10, 1, 23, 59) },
  { id: 'first', takenAt: at(2026, 10, 2, 0, 0) },
  { id: 'mid', takenAt: at(2026, 10, 5, 12) },
  { id: 'last', takenAt: at(2026, 10, 9, 23, 59) },
  { id: 'after', takenAt: at(2026, 10, 10, 0, 0) },
  { id: 'undated', takenAt: null },
]
const none = new Set<string>()

describe('photosInTrip', () => {
  it('includes both boundary days by local date', () => {
    expect(photosInTrip(photos, '2026-10-02', '2026-10-09', none).map((p) => p.id)).toEqual(['first', 'mid', 'last'])
  })

  it('a one-day trip', () => {
    expect(photosInTrip(photos, '2026-10-05', '2026-10-05', none).map((p) => p.id)).toEqual(['mid'])
  })

  it('needs both dates', () => {
    expect(photosInTrip(photos, null, '2026-10-09', none)).toEqual([])
    expect(photosInTrip(photos, '2026-10-02', null, none)).toEqual([])
  })

  it('excludes undated and already linked photos', () => {
    expect(photosInTrip(photos, '2026-09-01', '2026-11-01', new Set(['mid'])).map((p) => p.id)).toEqual(['before', 'first', 'last', 'after'])
  })
})

describe('localDate', () => {
  it('reads an instant in the local zone', () => {
    expect(localDate(at(2026, 1, 3, 0, 30))).toBe('2026-01-03')
  })
})
