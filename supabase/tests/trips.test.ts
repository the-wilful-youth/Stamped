// Trip helpers from 0004, and the M5 rule that a planned date is never a visit date.
import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
let trip: string

const addTripPlace = (user: string, tripId: string, name: string, osm: string) =>
  as<{ id: string }>(user, `select public.add_trip_place($1, $2, 'Uttarakhand', 'in', 30.7, 79.0, $3) as id`, [tripId, name, osm])
const stops = () => as<{ name: string; position: number }>(A,
  `select d.name, td.position from trip_destinations td join destinations d on d.id = td.destination_id order by td.position`)

beforeAll(async () => {
  ;({ as } = await makeDb())
  trip = (await as<{ id: string }>(A, `insert into trips (name, status) values ('Char Dham', 'planned') returning id`))[0].id
})

describe('add_trip_place', () => {
  it('appends stops in order, reuses the same OSM place, and adds no wishlist entry', async () => {
    const k = (await addTripPlace(A, trip, 'Kedarnath', 'N1'))[0].id
    await addTripPlace(A, trip, 'Badrinath', 'N2')
    expect((await addTripPlace(A, trip, 'Kedarnath', 'N1'))[0].id).toBe(k)
    expect(await stops()).toEqual([{ name: 'Kedarnath', position: 0 }, { name: 'Badrinath', position: 1 }])
    expect(await as(A, 'select * from wishlist_entries')).toEqual([])
    expect(await as(A, `select status from destination_status where id = $1`, [k])).toEqual([{ status: 'planned' }])
  })

  it("can't attach to another user's trip", async () => {
    await expect(addTripPlace(B, trip, 'Gangotri', 'N3')).rejects.toThrow()
  })
})

describe('reorder_trip_stops', () => {
  const ids = async () => (await as<{ id: string }>(A, 'select id from trip_destinations order by position')).map((r) => r.id)

  it('saves the new order', async () => {
    const [k, b] = await ids()
    await as(A, 'select public.reorder_trip_stops($1, $2)', [trip, [b, k]])
    expect((await stops()).map((s) => s.name)).toEqual(['Badrinath', 'Kedarnath'])
  })

  it('rejects a stale or partial list and changes nothing', async () => {
    const [first] = await ids()
    await expect(as(A, 'select public.reorder_trip_stops($1, $2)', [trip, [first]])).rejects.toThrow(/out of date/)
    await expect(as(A, 'select public.reorder_trip_stops($1, $2)', [trip, [first, first]])).rejects.toThrow(/out of date/)
    expect((await stops()).map((s) => s.name)).toEqual(['Badrinath', 'Kedarnath'])
  })

  it("does nothing to another user's trip", async () => {
    await expect(as(B, 'select public.reorder_trip_stops($1, $2)', [trip, []])).rejects.toThrow()
  })

  it('signed-out callers get nothing', async () => {
    await expect(as(null, `select public.reorder_trip_stops($1, '{}')`, [trip])).rejects.toThrow(/permission denied/)
  })
})

describe('a planned date is never a visit date', () => {
  it('setting planned dates and completing the trip creates no visit and no dated history', async () => {
    await as(A, `update trip_destinations set planned_date = '2027-05-10'`)
    await as(A, `update trips set status = 'completed', start_date = '2027-05-09', end_date = '2027-05-20'`)
    expect(await as(A, 'select * from visits')).toEqual([])
    // Completed trip, no visits, no wishlist: the stops leave the map rather than showing as visited.
    expect(await as(A, 'select * from destination_status')).toEqual([])
  })

  it('a real visit linked to the trip keeps its own date, not the planned one', async () => {
    const [{ destination_id }] = await as<{ destination_id: string }>(A, 'select destination_id from trip_destinations order by position limit 1')
    await as(A, `insert into visits (destination_id, start_date, end_date, date_precision, trip_id) values ($1, '2027-05-12', '2027-05-12', 'day', $2)`, [destination_id, trip])
    expect(await as(A, `select to_char(start_date, 'YYYY-MM-DD') as d from visits`)).toEqual([{ d: '2027-05-12' }])
  })
})
