import { describe, expect, it } from 'vitest'
import { extendsByOne, leadPhoto, stopVisit } from './replay'

const trip = { id: 't1', startDate: '2026-10-02', endDate: '2026-10-09' }
const visit = (id: string, placeId: string, startDate: string | null, tripId: string | null = null) => ({ id, startDate, precision: 'day' as const, tripId, place: { id: placeId } })
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).toISOString()
const photo = (id: string, placeId: string, takenAt: string | null, favourite = false) => ({ id, takenAt, favourite, links: [{ destinationId: placeId }] })

describe('stopVisit', () => {
  it('prefers the visit linked to this trip', () => {
    const vs = [visit('in', 'p', '2026-10-03'), visit('linked', 'p', '2019-01-01', 't1')]
    expect(stopVisit('p', trip, vs)?.id).toBe('linked')
  })
  it('falls back to a visit within the trip dates, never an unrelated one', () => {
    expect(stopVisit('p', trip, [visit('old', 'p', '2019-01-01'), visit('in', 'p', '2026-10-09')])?.id).toBe('in')
    expect(stopVisit('p', trip, [visit('old', 'p', '2019-01-01'), visit('other', 'q', '2026-10-03', 't1')])).toBeUndefined()
  })
})

describe('leadPhoto', () => {
  it('ranks trip-day photos over favourites over the rest, keeping list order on ties', () => {
    const ps = [photo('a', 'p', at(2020, 1, 1)), photo('fav', 'p', at(2020, 1, 2), true), photo('trip', 'p', at(2026, 10, 5)), photo('trip2', 'p', at(2026, 10, 6))]
    expect(leadPhoto('p', trip, ps)?.id).toBe('trip')
    expect(leadPhoto('p', trip, ps.slice(0, 2))?.id).toBe('fav')
    expect(leadPhoto('p', trip, ps.slice(0, 1))?.id).toBe('a')
  })
  it('ignores photos of other places', () => {
    expect(leadPhoto('x', trip, [photo('a', 'p', null)])).toBeUndefined()
  })
})

describe('extendsByOne', () => {
  const a: [number, number] = [1, 2]
  const b: [number, number] = [3, 4]
  const c: [number, number] = [5, 6]
  it('is true only for the same route plus one point', () => {
    expect(extendsByOne([a], [a, b])).toBe(true)
    expect(extendsByOne([a, b], [a, b, c])).toBe(true)
    expect(extendsByOne([], [a])).toBe(false)
    expect(extendsByOne([a, b], [a, c, b])).toBe(false)
    expect(extendsByOne([a, b], [a])).toBe(false)
    expect(extendsByOne([a], [a, b, c])).toBe(false)
  })
})
