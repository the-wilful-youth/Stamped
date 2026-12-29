// Checks that one user can never see or touch another user's rows.
import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
let db: Awaited<ReturnType<typeof makeDb>>['db']

const addPlace = (user: string, name: string, status: string, osm: string | null = null) =>
  as<{ id: string }>(user, `select public.add_place($1, 'Uttarakhand', 'in', 30.357, 78.016, $2, $3, '2026-10-02') as id`, [name, osm, status])

let aDest: string

beforeAll(async () => {
  ;({ as, db } = await makeDb())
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

describe('foundation tables (trips, photos, memories, hot lists)', () => {
  it("B sees none of A's trips, photos, memories or follows", async () => {
    const [t] = await as<{ id: string }>(A, `insert into trips (name) values ('Char Dham 2027') returning id`)
    await as(A, `insert into trip_destinations (trip_id, destination_id) values ($1, $2)`, [t.id, aDest])
    await as(A, `insert into photos (original_name) values ('a.jpg')`)
    await as(A, `insert into memories (title) values ('Dawn at the ghat')`)
    await as(A, `insert into profiles default values`)
    for (const tb of ['trips', 'trip_destinations', 'photos', 'photo_links', 'memories', 'memory_photos', 'collection_follows', 'profiles']) {
      expect(await as(B, `select * from ${tb}`)).toEqual([])
    }
  })

  it("B can't attach A's trip to B's visit, or link A's photo", async () => {
    const [t] = await as<{ id: string }>(A, `select id from trips limit 1`)
    const [p] = await as<{ id: string }>(A, `select id from photos limit 1`)
    const [bd] = await addPlace(B, 'Rishikesh', 'visited', 'N900')
    await expect(as(B, `update visits set trip_id = $1 where destination_id = $2`, [t.id, bd.id])).rejects.toThrow(/foreign key/)
    await expect(as(B, `insert into photo_links (photo_id, destination_id) values ($1, $2)`, [p.id, bd.id])).rejects.toThrow()
  })

  it('a planned trip stop shows as planned, never visited; a visit wins', async () => {
    const [d] = await addPlace(A, 'Kedarnath', 'wishlist', 'N901')
    const [t] = await as<{ id: string }>(A, `insert into trips (name, status) values ('Kedar trek', 'planned') returning id`)
    await as(A, `insert into trip_destinations (trip_id, destination_id, planned_date) values ($1, $2, '2027-05-10')`, [t.id, d.id])
    expect(await as(A, 'select status from destination_status where id = $1', [d.id])).toEqual([{ status: 'planned' }])
    await as(A, `update trips set status = 'completed' where id = $1`, [t.id])
    expect(await as(A, 'select status from destination_status where id = $1', [d.id])).toEqual([{ status: 'wishlist' }])
  })

  it('catalogue is readable by signed-in users and writable by no one', async () => {
    await db.exec(`insert into places (slug, name, country_code, lat, lon, verification_status, source_reference) values ('test-site', 'Test', 'IN', 25, 80, 'verified', 'test')`)
    expect((await as(B, `select slug from places where slug = 'test-site'`)).length).toBe(1)
    await expect(as(A, `insert into places (slug, name, country_code, lat, lon, verification_status, source_reference) values ('x', 'x', 'IN', 0, 0, 'verified', 'x')`)).rejects.toThrow(/permission denied/)
    expect((await as(null, `select slug from places where slug = 'test-site'`)).length).toBe(1) // public catalogue, readable signed out
  })
})

describe('photo links', () => {
  it('link a photo to the same trip only once', async () => {
    const [t] = await as<{ id: string }>(A, `insert into trips (name) values ('Link test') returning id`)
    const [p] = await as<{ id: string }>(A, `insert into photos (original_name) values ('dup.jpg') returning id`)
    await as(A, 'insert into photo_links (photo_id, trip_id) values ($1, $2)', [p.id, t.id])
    await expect(as(A, 'insert into photo_links (photo_id, trip_id) values ($1, $2)', [p.id, t.id])).rejects.toThrow(/duplicate key/)
  })
})

describe('grants beyond RLS (0041)', () => {
  it("signed-in users can't truncate, even their own tables (TRUNCATE ignores RLS)", async () => {
    const { as } = await makeDb()
    for (const table of ['visits', 'destinations', 'trips', 'places']) await expect(as(A, `truncate public.${table}`)).rejects.toThrow(/permission denied/)
  }, 30_000) // builds its own database
})

describe('indexes', () => {
  it('every table with a user_id has an index starting with it (RLS filters every query on it)', async () => {
    const { db } = await makeDb()
    const missing = (await db.query<{ tbl: string }>(`
      select c.relname as tbl from pg_class c join pg_namespace n on n.oid = c.relnamespace
      join pg_attribute a on a.attrelid = c.oid and a.attname = 'user_id'
      where n.nspname = 'public' and c.relkind = 'r'
        and not exists (select 1 from pg_index i where i.indrelid = c.oid and i.indkey[0] = a.attnum)`)).rows.map((r) => r.tbl)
    expect(missing).toEqual([])
  }, 30_000)
})

describe('client error reports (write-only)', () => {
  it('a signed-in user can file a report, but nobody can read reports, forge the owner, or write signed out', async () => {
    const { db, as } = await makeDb()
    const file = (user: string | null, extra = '') =>
      as(user, `insert into client_errors (kind, message, path${extra ? ', user_id' : ''}) values ('render', 'boom', '/stats'${extra})`)
    await file(A)
    await expect(as(A, 'select * from client_errors')).rejects.toThrow(/permission denied/)
    await expect(as(B, 'select * from client_errors')).rejects.toThrow(/permission denied/)
    await expect(file(A, `, '${B}'`)).rejects.toThrow(/permission denied/) // user_id isn't writable: it comes from auth.uid()
    await expect(file(null)).rejects.toThrow(/permission denied/)
    await expect(as(A, `insert into client_errors (kind, message, path) values ('render', $1, '/')`, ['x'.repeat(501)])).rejects.toThrow(/check constraint/)
    await expect(as(A, `insert into client_errors (kind, message, path) values ('anything', 'm', '/')`)).rejects.toThrow(/check constraint/)
    const rows = (await db.query<{ user_id: string; message: string }>('select user_id, message from client_errors')).rows
    expect(rows).toEqual([{ user_id: A, message: 'boom' }]) // the owner (dashboard) sees exactly one, attributed correctly
  }, 30_000)
})
