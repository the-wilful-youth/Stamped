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
  const v = await as<{ id: string }>(A, `select public.add_place('Secret Cafe', 'Goa', 'IN', 15.5, 73.8, 'N7', 'visited', '2025-12-31') as id`)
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
