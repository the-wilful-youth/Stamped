// add_trip_catalog_stop from 0011: a Hot List site as a trip stop, linked to the catalogue, with no wishlist entry.
import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
let trip: string
let kedarnath: string

const addStop = (user: string | null, placeId: string) =>
  as<{ id: string }>(user, 'select public.add_trip_catalog_stop($1, $2) as id', [trip, placeId])

beforeAll(async () => {
  ;({ as } = await makeDb())
  trip = (await as<{ id: string }>(A, `insert into trips (name, status) values ('Char Dham', 'planned') returning id`))[0].id
  kedarnath = (await as<{ id: string }>(A, `select id from places where slug = 'kedarnath'`))[0].id
})

describe('add_trip_catalog_stop', () => {
  it('creates a linked destination and appends it as a stop, with no wishlist entry or visit', async () => {
    const [{ id }] = await addStop(A, kedarnath)
    expect(await as(A, 'select place_id from destinations where id = $1', [id])).toEqual([{ place_id: kedarnath }])
    expect(await as(A, 'select destination_id, position from trip_destinations')).toEqual([{ destination_id: id, position: 0 }])
    expect(await as(A, 'select * from wishlist_entries')).toEqual([])
    expect(await as(A, 'select * from visits')).toEqual([])
    expect(await as(A, 'select status from destination_status where id = $1', [id])).toEqual([{ status: 'planned' }])
  })

  it('a second call reuses the destination and adds no second stop', async () => {
    const [{ id }] = await addStop(A, kedarnath)
    expect(await as(A, 'select count(*)::int as n from destinations')).toEqual([{ n: 1 }])
    expect(await as(A, 'select destination_id from trip_destinations')).toEqual([{ destination_id: id }])
  })

  it('appends after existing stops and reuses an already linked destination', async () => {
    const badri = (await as<{ id: string }>(A, `select id from places where slug = 'badrinath'`))[0].id
    const dest = (await as<{ id: string }>(A, `select public.add_catalog_place($1, 'visited') as id`, [badri]))[0].id
    expect((await addStop(A, badri))[0].id).toBe(dest)
    expect(await as(A, 'select position from trip_destinations where destination_id = $1', [dest])).toEqual([{ position: 1 }])
  })

  it("B can't add to A's trip, and nothing is left behind", async () => {
    await expect(addStop(B, kedarnath)).rejects.toThrow(/trip not found/)
    expect(await as(B, 'select * from destinations')).toEqual([])
  })

  it('signed-out callers are denied', async () => {
    await expect(addStop(null, kedarnath)).rejects.toThrow(/permission denied/)
  })
})
