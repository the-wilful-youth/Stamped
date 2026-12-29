// Public atlas links (0025): owner-only rows; anon sees visited pins + followed list counts only through get_shared_atlas.
import { createHash, randomBytes } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
const newToken = () => randomBytes(16).toString('base64url')
const hash = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex')
const share = async (user: string, token: string) => (await as<{ id: string }>(user, 'insert into atlas_shares (token_hash) values ($1) returning id', [hash(token)]))[0].id
const revoke = (user: string, id: string) => as(user, 'update atlas_shares set revoked_at = now() where id = $1 returning id', [id])
const get = async (user: string | null, token: string) => (await as<{ j: unknown }>(user, 'select public.get_shared_atlas($1) as j', [token]))[0].j
const placeId = async (slug: string) => (await as<{ id: string }>(A, 'select id from places where slug = $1', [slug]))[0].id

beforeAll(async () => {
  ;({ as } = await makeDb())
  const jyotirlingas = (await as<{ id: string }>(A, `select id from collections where slug = '12-jyotirlingas'`))[0].id
  await as(A, 'insert into collection_follows (collection_id) values ($1)', [jyotirlingas])
  await as(A, `select public.add_catalog_place($1, 'visited', '2026-03-04')`, [await placeId('kedarnath')])
  // Contested site: A counts Parli for Vaidyanath and has visited Parli.
  await as(A, 'insert into site_choices (place_id, chosen_id) values ($1, $2)', [await placeId('vaidyanath'), await placeId('parli-vaijnath')])
  await as(A, `select public.add_catalog_place($1, 'visited')`, [await placeId('parli-vaijnath')])
  await as(A, `select public.add_catalog_place($1, 'wishlist')`, [await placeId('somnath')]) // wishlist: never shown
  const v = await as<{ id: string }>(A, `select public.add_place('Secret Cafe', 'Goa', 'IN', 15.512345, 73.876543, 'N7', 'visited', '2025-12-31') as id`)
  await as(A, `update visits set note = 'private note' where destination_id = $1`, [v[0].id])
  const gone = await as<{ id: string }>(A, `select public.add_place('Archived Spot', null, 'IN', 20, 75, 'N8', 'visited') as id`)
  await as(A, 'update destinations set archived_at = now() where id = $1', [gone[0].id])
  await as(B, `select public.add_place('B Place', null, 'IN', 10, 76, 'N9', 'visited')`)
})

describe('owner', () => {
  it('has one live link at a time and can revoke it', async () => {
    const id = await share(A, newToken())
    await expect(share(A, newToken())).rejects.toThrow()
    await revoke(A, id)
    await revoke(A, await share(A, newToken()))
  })

  it("can't repoint a link", async () => {
    const id = await share(A, newToken())
    await expect(as(A, 'update atlas_shares set token_hash = $2 where id = $1', [id, hash('x')])).rejects.toThrow(/permission denied/)
    await revoke(A, id)
  })

  it("other users can't see or revoke A's link", async () => {
    const t = newToken()
    const id = await share(A, t)
    expect(await as(B, 'select * from atlas_shares')).toEqual([])
    expect(await revoke(B, id)).toEqual([])
    expect(await as(B, 'delete from atlas_shares where id = $1 returning id', [id])).toEqual([])
    expect(await get(null, t)).not.toBeNull()
    await revoke(A, id)
  })
})

describe('get_shared_atlas', () => {
  it('returns only visited pins and list counts, to anon and signed-in alike', async () => {
    const t = newToken()
    const id = await share(A, t)
    const j = (await get(null, t)) as { pins: Record<string, unknown>[]; lists: Record<string, unknown>[] }
    expect(Object.keys(j).sort()).toEqual(['lists', 'pins'])
    expect(j.pins.map((p) => p.name)).toEqual(['Kedarnath Temple', 'Secret Cafe', 'Shri Vaijnath Temple, Parli'].sort())
    for (const p of j.pins) expect(Object.keys(p).sort()).toEqual(['country_code', 'lat', 'lon', 'name', 'region'])
    expect(j.lists).toEqual([{ name: expect.any(String), total: 12, visited: 2 }])
    // Self-added places are rounded to ~1 km; catalogue sites keep their exact coordinates.
    expect(j.pins.find((p) => p.name === 'Secret Cafe')).toMatchObject({ lat: 15.51, lon: 73.88 })
    const [kedarnath] = await as<{ lat: number; lon: number }>(A, `select lat, lon from places where slug = 'kedarnath'`)
    expect(j.pins.find((p) => p.name === 'Kedarnath Temple')).toMatchObject({ lat: kedarnath.lat, lon: kedarnath.lon })
    const text = JSON.stringify(j)
    for (const leak of [A, B, 'user_id', 'private note', '2025', '2026', 'Somnath', 'Archived', 'B Place', 'place_id', 'id"']) expect(text).not.toContain(leak)
    expect(await get(B, t)).toEqual(j)
    await revoke(A, id)
  })

  it('returns null for revoked, random, empty and oversized tokens', async () => {
    const revoked = newToken()
    await revoke(A, await share(A, revoked))
    for (const t of [revoked, newToken(), '', 'x'.repeat(5000)]) expect(await get(null, t)).toBeNull()
  })

  it('anon has no direct table access', async () => {
    for (const table of ['atlas_shares', 'destinations', 'visits', 'site_choices', 'collection_follows'])
      await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/)
  })
})

describe('custom handle (0039)', () => {
  const setHandle = (user: string, id: string, handle: string | null) => as(user, 'update atlas_shares set handle = $2 where id = $1 returning id', [id, handle])
  const byHandle = async (user: string | null, h: string) => (await as<{ j: unknown }>(user, 'select public.get_public_atlas($1) as j', [h]))[0].j

  it('serves the same atlas as the token, only while the link is on', async () => {
    const t = newToken()
    const id = await share(A, t)
    await setHandle(A, id, 'wanderer-a')
    expect(await byHandle(null, 'wanderer-a')).toEqual(await get(null, t))
    expect(await byHandle(null, 'Wanderer-A')).toEqual(await get(null, t)) // case-insensitive lookup
    await revoke(A, id)
    expect(await byHandle(null, 'wanderer-a')).toBeNull()
  })

  it('rejects malformed and reserved handles', async () => {
    const id = await share(A, newToken())
    for (const bad of ['ab', 'Upper', '-lead', 'trail-', 'two--dash', 'x'.repeat(31), 'with space', 'admin', 'stamped'])
      await expect(setHandle(A, id, bad)).rejects.toThrow(/check constraint/)
    await revoke(A, id)
  })

  it('is unique among live links, and freed when a link is turned off', async () => {
    const a = await share(A, newToken())
    await setHandle(A, a, 'taken')
    const b = await share(B, newToken())
    await expect(setHandle(B, b, 'taken')).rejects.toThrow(/duplicate key/)
    expect(await setHandle(B, a, 'stolen')).toEqual([]) // can't edit A's row
    await revoke(A, a)
    await setHandle(B, b, 'taken')
    await revoke(B, b)
  })

  it('returns null for unknown or oversized handles, and the inner function is not callable', async () => {
    for (const h of ['nobody-here', '', 'x'.repeat(5000)]) expect(await byHandle(null, h)).toBeNull()
    for (const user of [null, A]) await expect(as(user, 'select public.shared_atlas_for($1)', [A])).rejects.toThrow(/permission denied/)
  })
})
