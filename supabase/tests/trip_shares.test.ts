// Revocable journey links (0017): owner-only rows, anon sees one trip's public fields only through get_shared_trip.
import { createHash, randomBytes } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
let trip: string
const newToken = () => randomBytes(16).toString('base64url')
const hash = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex')
const share = async (user: string, token: string, expires: string | null = null) =>
  (await as<{ id: string }>(user, `insert into trip_shares (trip_id, token_hash, expires_at) values ($1, $2, $3) returning id`, [trip, hash(token), expires]))[0].id
const get = async (user: string | null, token: string) => (await as<{ j: unknown }>(user, 'select public.get_shared_trip($1) as j', [token]))[0].j

beforeAll(async () => {
  ;({ as } = await makeDb())
  trip = (await as<{ id: string }>(A, `insert into trips (name, status, start_date, notes) values ('Char Dham', 'planned', '2027-05-01', 'secret note') returning id`))[0].id
  await as(A, `select public.add_trip_place($1, 'Kedarnath', 'Uttarakhand', 'IN', 30.73, 79.07, 'N1')`, [trip])
  await as(A, `select public.add_trip_place($1, 'Badrinath', 'Uttarakhand', 'IN', 30.74, 79.49, 'N2')`, [trip])
  await as(A, `update trip_destinations set planned_date = '2027-05-03' where position = 1`)
  await as(A, `select public.add_place('Home', null, 'IN', 28.6, 77.2, 'N9', 'visited', '2026-01-01')`) // must never leak
})

describe('owner', () => {
  it('creates, lists and revokes a link', async () => {
    const id = await share(A, newToken())
    expect((await as(A, 'select id from trip_shares where revoked_at is null')).map((r) => r.id)).toContain(id)
    await as(A, 'update trip_shares set revoked_at = now() where id = $1', [id])
    expect(await as(A, 'select id from trip_shares where id = $1 and revoked_at is null', [id])).toEqual([])
  })

  it("can't repoint a link to another token", async () => {
    const id = await share(A, newToken())
    await expect(as(A, `update trip_shares set token_hash = $2 where id = $1`, [id, hash('x')])).rejects.toThrow(/permission denied/)
  })
})

describe('other users', () => {
  it("can't see, revoke or delete A's links, or share A's trip", async () => {
    const t = newToken()
    const id = await share(A, t)
    expect(await as(B, 'select * from trip_shares')).toEqual([])
    expect(await as(B, 'update trip_shares set revoked_at = now() where id = $1 returning id', [id])).toEqual([])
    expect(await as(B, 'delete from trip_shares where id = $1 returning id', [id])).toEqual([])
    expect(await get(null, t)).not.toBeNull()
    await expect(share(B, newToken())).rejects.toThrow()
  })
})

describe('get_shared_trip', () => {
  it('returns only the allowed fields for a valid token, signed in or out', async () => {
    const t = newToken()
    await share(A, t)
    const j = (await get(null, t)) as Record<string, unknown>
    expect(Object.keys(j).sort()).toEqual(['end_date', 'name', 'start_date', 'status', 'stops'])
    expect(j).toMatchObject({ name: 'Char Dham', status: 'planned', start_date: '2027-05-01', end_date: null })
    const stops = j.stops as Record<string, unknown>[]
    expect(stops.map((s) => s.name)).toEqual(['Kedarnath', 'Badrinath'])
    expect(Object.keys(stops[0]).sort()).toEqual(['country_code', 'lat', 'lon', 'name', 'planned_date', 'region'])
    expect(stops[1].planned_date).toBe('2027-05-03')
    const text = JSON.stringify(j)
    for (const leak of [A, 'user_id', 'secret note', 'Home', 'visit']) expect(text).not.toContain(leak)
    expect(await get(B, t)).toEqual(j)
  })

  it('returns null for revoked, expired, random, empty and archived', async () => {
    const revoked = newToken()
    await as(A, 'update trip_shares set revoked_at = now() where id = $1', [await share(A, revoked)])
    const expired = newToken()
    await share(A, expired, '2000-01-01T00:00:00Z')
    for (const t of [revoked, expired, newToken(), '', 'x'.repeat(5000)]) expect(await get(null, t)).toBeNull()

    const t = newToken()
    await share(A, t, '2999-01-01T00:00:00Z')
    expect(await get(null, t)).not.toBeNull()
    await as(A, 'update trips set archived_at = now() where id = $1', [trip])
    expect(await get(null, t)).toBeNull()
    await as(A, 'update trips set archived_at = null where id = $1', [trip])
  })

  it('anon has no direct table access', async () => {
    for (const table of ['trip_shares', 'trips', 'trip_destinations', 'destinations'])
      await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/)
  })
})

describe('stop privacy (0040)', () => {
  it('rounds self-added stops to ~1 km, keeps catalogue stops exact, and hides removed stops', async () => {
    const t2 = (await as<{ id: string }>(A, `insert into trips (name, status) values ('Rounding', 'planned') returning id`))[0].id
    await as(A, `select public.add_trip_place($1, 'Guesthouse', 'Uttarakhand', 'IN', 30.123456, 78.987654, 'N3')`, [t2])
    const [badri] = await as<{ id: string; lat: number; lon: number }>(A, `select id, lat, lon from places where slug = 'badrinath'`)
    await as(A, 'select public.add_trip_catalog_stop($1, $2)', [t2, badri.id])
    await as(A, `select public.add_trip_place($1, 'Removed Spot', null, 'IN', 25, 80, 'N4')`, [t2])
    await as(A, `update destinations set archived_at = now() where name = 'Removed Spot'`)
    const token = newToken()
    await as(A, 'insert into trip_shares (trip_id, token_hash) values ($1, $2)', [t2, hash(token)])
    const stops = ((await get(null, token)) as { stops: Record<string, unknown>[] }).stops
    expect(stops.map((s) => s.name)).toEqual(['Guesthouse', expect.stringContaining('Badrinath')])
    expect(stops[0]).toMatchObject({ lat: 30.12, lon: 78.99 })
    expect(stops[1]).toMatchObject({ lat: badri.lat, lon: badri.lon })
  })
})
