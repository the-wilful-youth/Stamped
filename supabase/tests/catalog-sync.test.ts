// The Hot Lists catalogue lives in supabase/catalog/*.json; scripts/sync-catalog.mjs turns it into idempotent SQL.
import { describe, expect, it } from 'vitest'
import { buildCatalogSyncSql, loadCatalog } from '../../scripts/sync-catalog.mjs'
import { SNAPSHOT, describeDiff, diffSnapshots } from '../../scripts/apply-catalog.mjs'
import { A, makeDb } from './harness'

const DB_TEST = 30_000 // builds a full database and syncs 453 sites; slow under the full suite's parallel load

const PLACES = `select id, slug, name, alternate_names, lat, lon, city, region, trim(country_code) as country_code,
                       elevation_m, verification_status, source_reference, notes, alternative_of
                from public.places order by slug`
const COLLECTIONS = `select id, slug, name, description, source_reference, kind, sort from public.collections order by slug`
const LINKS = `select c.slug as col, p.slug as place, cp.position
               from public.collection_places cp
               join public.collections c on c.id = cp.collection_id
               join public.places p on p.id = cp.place_id
               order by c.slug, cp.position`

type Db = Awaited<ReturnType<typeof makeDb>>['db']
const snapshot = async (db: Db) => ({ places: (await db.query(PLACES)).rows, collections: (await db.query(COLLECTIONS)).rows, links: (await db.query(LINKS)).rows })

describe('catalog JSON', () => {
  it('validates all 34 Hot List files and 453 places', () => {
    const catalog = loadCatalog()
    expect(catalog.collections).toHaveLength(34)
    expect(catalog.places).toHaveLength(453)
    expect(catalog.alternatives).toHaveLength(6)
  })

  it(
    'keeps every site and list the migrations created, with the same list memberships',
    async () => {
      const { db } = await makeDb({ catalog: false })
      const catalog = loadCatalog()
      const jsonSlugs = new Set(catalog.places.map((p) => p.slug))
      const migrated = (await db.query<{ slug: string }>('select slug from public.places')).rows.map((r) => r.slug)
      expect(migrated.filter((s) => !jsonSlugs.has(s))).toEqual([]) // nothing silently dropped
      const migratedLinks = (await db.query<{ col: string; place: string }>(LINKS)).rows.map((r) => `${r.col}/${r.place}`)
      const jsonLinks = catalog.collections.flatMap((c) => c.place_slugs.map((s) => `${c.slug}/${s}`))
      expect(migratedLinks.filter((l) => !jsonLinks.includes(l))).toEqual([])
    },
    DB_TEST,
  )
})

describe('catalog sync', () => {
  it(
    'is idempotent, keeps every id, and never unlinks a user visit',
    async () => {
      const { db, as } = await makeDb()
      const before = await snapshot(db)
      const raghunath = (before.places as { id: string; slug: string }[]).find((r) => r.slug === 'raghunath-temple-devprayag')!.id
      await as(A, `select public.add_catalog_place($1, 'visited', '2026-10-01')`, [raghunath])

      const sql = buildCatalogSyncSql(loadCatalog())
      await db.exec(sql)
      await db.exec(sql)

      expect(await snapshot(db)).toEqual(before)
      expect((await as<{ place_id: string }>(A, 'select place_id from public.destinations'))[0]?.place_id).toBe(raghunath)
    },
    DB_TEST,
  )

  it(
    'rebuilds an empty catalogue identically from the JSON alone',
    async () => {
      const { db } = await makeDb()
      const { links } = await snapshot(db)
      await db.exec('delete from public.collection_places; delete from public.collections; delete from public.places;')
      await db.exec(buildCatalogSyncSql(loadCatalog()))
      expect(Number((await db.query<{ n: string }>('select count(*) as n from public.places')).rows[0].n)).toBe(453)
      expect((await snapshot(db)).links).toEqual(links)
    },
    DB_TEST,
  )

  it(
    "catalog:apply's report names exactly what a JSON edit changes",
    async () => {
      const { db } = await makeDb()
      const snap = async () => Object.fromEntries(await Promise.all(Object.entries(SNAPSHOT).map(async ([k, q]) => [k, (await db.query(q as string)).rows])))
      const catalog = loadCatalog()
      catalog.places.find((p) => p.slug === 'kedarnath')!.lat = 30.7353
      catalog.collections.find((c) => c.slug === 'panch-kedar')!.place_slugs.pop() // drop the last site from one list
      const before = await snap()
      await db.exec(buildCatalogSyncSql(catalog))
      const d = diffSnapshots(before, await snap())
      expect(d.places).toEqual({ added: [], changed: ['kedarnath'], removed: [] })
      expect(d.lists).toEqual({ added: [], changed: [], removed: [] })
      expect(d.memberships.removed).toHaveLength(1)
      expect(d.memberships.removed[0]).toMatch(/^panch-kedar\//)
      expect(describeDiff(diffSnapshots(before, before))).toBe('places: no change\nlists: no change\nmemberships: no change')
    },
    DB_TEST,
  )

  it(
    'applies a coordinate fix made only in the JSON',
    async () => {
      const { db } = await makeDb()
      const catalog = loadCatalog()
      const kedarnath = catalog.places.find((p) => p.slug === 'kedarnath')!
      kedarnath.lat = 30.7353
      await db.exec(buildCatalogSyncSql(catalog))
      expect((await db.query<{ lat: number }>(`select lat from public.places where slug = 'kedarnath'`)).rows[0].lat).toBe(30.7353)
    },
    DB_TEST,
  )
})
