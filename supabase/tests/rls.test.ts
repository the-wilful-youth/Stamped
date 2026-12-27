// Runs the real migrations on PGlite (Postgres in WASM) with a stub of Supabase's auth schema,
// then checks that one user can never see or touch another user's rows.
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
const db = new PGlite()

// Minimal stand-in for what Supabase provides: roles, auth.users, auth.uid() from the JWT claims.
const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  insert into auth.users values ('${A}'), ('${B}');
`

/** Runs sql as a signed-in user (or anon), the way PostgREST does: role + JWT claims, in a transaction. */
async function as<T = Record<string, unknown>>(user: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('role', $1, true), set_config('request.jwt.claims', $2, true)`, [
      user ? 'authenticated' : 'anon',
      JSON.stringify(user ? { sub: user } : {}),
    ])
    return (await tx.query<T>(sql, params)).rows
  })
}

const addPlace = (user: string, name: string, status: string, osm: string | null = null) =>
  as<{ id: string }>(user, `select public.add_place($1, 'Uttarakhand', 'in', 30.357, 78.016, $2, $3, '2026-10-02') as id`, [name, osm, status])

let aDest: string

beforeAll(async () => {
  await db.exec(SUPABASE_STUB)
  for (const f of readdirSync('supabase/migrations').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'))
  aDest = (await addPlace(A, 'Tapkeshwar Temple', 'visited', 'N123'))[0].id
})

describe('row-level security', () => {
  it('the owner sees their place as visited', async () => {
    const rows = await as(A, 'select name, status, country_code from destination_status')
    expect(rows).toEqual([{ name: 'Tapkeshwar Temple', status: 'visited', country_code: 'IN' }])
  })

  it("another user sees none of it, through the view or the tables", async () => {
    for (const t of ['destination_status', 'destinations', 'visits', 'wishlist_entries']) {
      expect(await as(B, `select * from ${t}`)).toEqual([])
    }
  })

  it("another user can't change or delete it", async () => {
    await as(B, `update destinations set name = 'hacked' where id = $1`, [aDest])
    await as(B, `delete from destinations where id = $1`, [aDest])
    expect(await as(A, 'select name from destinations')).toEqual([{ name: 'Tapkeshwar Temple' }])
  })

  it("another user can't write rows owned by someone else", async () => {
    await expect(as(B, `insert into destinations (user_id, name, country_code, lat, lon) values ($1, 'x', 'IN', 0, 0)`, [A])).rejects.toThrow(/row-level security/)
    await expect(as(B, `insert into visits (destination_id) values ($1)`, [aDest])).rejects.toThrow() // A's destination, B's visit
    await expect(as(B, `update destinations set user_id = $1`, [B])).resolves.toEqual([]) // matches no rows of B's
  })

  it('signed-out (anon) callers get nothing at all', async () => {
    await expect(as(null, 'select * from destinations')).rejects.toThrow(/permission denied/)
    await expect(as(null, 'select * from destination_status')).rejects.toThrow(/permission denied/)
    await expect(as(null, `select public.add_place('x', null, 'IN', 0, 0, null, 'visited')`)).rejects.toThrow(/permission denied/)
  })
})

describe('add_place and validation', () => {
  it('a second visit to the same OSM place reuses the destination', async () => {
    const again = (await addPlace(A, 'Tapkeshwar Temple', 'visited', 'N123'))[0].id
    expect(again).toBe(aDest)
    expect(await as(A, 'select count(*)::int as n from visits')).toEqual([{ n: 2 }])
  })

  it('wishlist-only places show as wishlist, and the same place for B is separate', async () => {
    await addPlace(A, "Robber's Cave", 'wishlist', 'W9')
    await addPlace(B, 'Tapkeshwar Temple', 'wishlist', 'N123')
    expect(await as(A, `select status from destination_status where name = 'Robber''s Cave'`)).toEqual([{ status: 'wishlist' }])
    expect(await as(B, 'select name, status from destination_status')).toEqual([{ name: 'Tapkeshwar Temple', status: 'wishlist' }])
  })

  it('rejects bad input at the database', async () => {
    await expect(as(A, `select public.add_place('x', null, 'IN', 91, 0, null, 'visited')`)).rejects.toThrow(/check constraint/)
    await expect(as(A, `select public.add_place('  ', null, 'IN', 0, 0, null, 'visited')`)).rejects.toThrow(/check constraint/)
    await expect(as(A, `select public.add_place('x', null, 'IN', 0, 0, null, 'planned')`)).rejects.toThrow(/status must be/)
    await expect(as(A, `select public.add_place('x', null, 'IN', 0, 0, 'javascript:1', 'visited')`)).rejects.toThrow(/check constraint/)
  })
})

describe('editing your own places', () => {
  it('rename, add a visit, and remove a visit work for the owner', async () => {
    const [d] = await addPlace(A, 'Sahastradhara', 'wishlist', 'N500')
    await as(A, `update destinations set name = 'Sahastradhara Falls' where id = $1`, [d.id])
    const [v] = await as<{ id: string }>(A, `insert into visits (destination_id, start_date, end_date, date_precision) values ($1, '2025-05-01', '2025-05-01', 'day') returning id`, [d.id])
    expect(await as(A, 'select name, status from destination_status where id = $1', [d.id])).toEqual([{ name: 'Sahastradhara Falls', status: 'visited' }])
    await as(A, 'delete from visits where id = $1', [v.id])
    expect(await as(A, 'select status from destination_status where id = $1', [d.id])).toEqual([{ status: 'wishlist' }])
  })

  it("another user can't rename, archive, or delete visits of your places", async () => {
    const [d] = await addPlace(A, 'Mussoorie', 'visited', 'N501')
    await as(B, `update destinations set name = 'x', archived_at = now() where id = $1`, [d.id])
    await as(B, 'delete from visits where destination_id = $1', [d.id])
    expect(await as(A, 'select name, status from destination_status where id = $1', [d.id])).toEqual([{ name: 'Mussoorie', status: 'visited' }])
  })

  it('archiving hides a place; adding it again later makes a fresh pin', async () => {
    const [d] = await addPlace(A, 'Dhanaulti', 'visited', 'N502')
    await as(A, 'update destinations set archived_at = now() where id = $1', [d.id])
    expect(await as(A, 'select id from destination_status where id = $1', [d.id])).toEqual([])
    const [again] = await addPlace(A, 'Dhanaulti', 'visited', 'N502')
    expect(again.id).not.toBe(d.id)
  })

  it('a rename still has to pass validation', async () => {
    await expect(as(A, `update destinations set name = '   ' where id = $1`, [aDest])).rejects.toThrow(/check constraint/)
  })
})
