import { describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/supabase', () => ({ supabase: {} })) // needs env vars CI doesn't have; unused here
const { toTrip, toVisit } = await import('./queries')

describe('toTrip', () => {
  it('counts stops and lists the route in stop order, skipping a stop whose place was deleted', () => {
    const trip = toTrip({
      id: 't1', name: 'Char Dham', status: 'planned', start_date: '2027-05-01', end_date: null, notes: null,
      trip_destinations: [
        { position: 3, destinations: { name: 'Badrinath' } },
        { position: 1, destinations: { name: 'Yamunotri' } },
        { position: 2, destinations: null },
      ],
    })
    expect(trip).toMatchObject({ id: 't1', status: 'planned', startDate: '2027-05-01', endDate: null, stopCount: 3, route: ['Yamunotri', 'Badrinath'] })
  })

  it('handles a trip with no stops', () => {
    expect(toTrip({ id: 't2', name: 'Someday', status: 'planned', start_date: null, end_date: null, notes: null })).toMatchObject({ stopCount: 0, route: [] })
  })
})

describe('toVisit', () => {
  it("takes the date from the visit and the place from its destination", () => {
    expect(toVisit({
      id: 'v1', start_date: '2026-10-01', date_precision: 'day', trip_id: null,
      destinations: { id: 'd1', name: 'Kedarnath', region: 'Uttarakhand', country_code: 'IN', lat: 30.73, lon: 79.07 },
    })).toEqual({ id: 'v1', startDate: '2026-10-01', precision: 'day', tripId: null, place: { id: 'd1', name: 'Kedarnath', region: 'Uttarakhand', countryCode: 'IN', lat: 30.73, lon: 79.07 } })
  })
})
