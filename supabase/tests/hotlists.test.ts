// Hot Lists seed and RPCs, against the real migrations on PGlite.
import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']

const placeId = async (slug: string) => (await as<{ id: string }>(A, 'select id from places where slug = $1', [slug]))[0].id
const addCatalog = (user: string, place: string, status: string, date: string | null = null) =>
  as<{ id: string }>(user, 'select public.add_catalog_place($1, $2, $3) as id', [place, status, date]).then((r) => r[0].id)

beforeAll(async () => {
  ;({ as } = await makeDb())
})

describe('seed', () => {
  it('gives every catalogue site a town or district', async () => {
    const rows = await as<{ n: number }>(A, `select count(*)::int as n from places where city is null`)
    expect(rows[0].n).toBe(0)
  })

  it('loads every list with the expected number of sites', async () => {
    const rows = await as<{ slug: string; n: number }>(A, `select c.slug, count(cp.place_id)::int as n from collections c left join collection_places cp on cp.collection_id = c.id group by c.slug order by c.slug`)
    expect(Object.fromEntries(rows.map((r) => [r.slug, r.n]))).toEqual({
      '12-jyotirlingas': 12,
      '18-shakti-peethas': 18,
      'char-dham': 4,
      'chota-char-dham': 4,
      'panch-kedar': 5,
      'panch-prayag': 5,
      'sapta-puri': 7, ashtavinayak: 8,
      'panch-bhuta-sthalams': 5,
      'navagraha-temples': 9,
      'unesco-india': 45,
      '51-shakti-peethas': 48,
      '108-shakti-peethas': 29,
      '108-divya-desams': 103,
      'arupadai-veedu': 6,
      'buddhist-circuit': 8,
      'tiger-reserves-india': 58,
      'maratha-military-landscapes': 12,
      'pancharama-kshetras': 5,
      'panch-badri': 5,
      'panch-kailash': 5,
      'pancha-sabhai': 5,
      'kumbh-mela-cities': 4,
      'navadevi-north-india': 9,
      '64-yogini-temples': 6,
      'jain-tirthas': 9,
      'panj-takht': 5,
      'famous-dargahs-india': 8,
      'churches-basilicas-india': 8,
      'sun-temples-india': 6,
      'stepwells-india': 8,
      'forts-of-rajasthan': 9,
      'high-passes-india': 10,
      'flagship-national-parks-india': 12,
    })
  })

  it('every listed site is in at least one list, and shared sites are one row', async () => {
    // Alternatives for contested sites (migration 0010) belong to no list by design.
    expect(await as(A, 'select slug from places p where p.alternative_of is null and not exists (select 1 from collection_places cp where cp.place_id = p.id)')).toEqual([])
    const kedar = await as<{ n: number }>(A, `select count(*)::int as n from collection_places cp join places p on p.id = cp.place_id where p.slug = 'kedarnath'`)
    expect(kedar[0].n).toBe(4) // Jyotirlingas, Chota Char Dham, Panch Kedar, 108 Shakti Peethas
  })

  it('slugs are unique and every place has a source', async () => {
    expect(await as(A, 'select slug from places group by slug having count(*) > 1')).toEqual([])
    expect(await as(A, 'select slug from collections group by slug having count(*) > 1')).toEqual([])
    expect(await as(A, `select slug from places where btrim(source_reference) = ''`)).toEqual([])
  })

  it('is public to read (for the CDN-cached /api/catalog) but writable by no one', async () => {
    expect((await as(null, 'select count(*)::int as n from collections'))[0].n).toBeGreaterThan(0)
    for (const user of [A, null]) {
      await expect(as(user, `insert into places (slug, name, country_code, lat, lon, verification_status, source_reference) values ('x', 'x', 'IN', 0, 0, 'verified', 'x')`)).rejects.toThrow()
      await expect(as(user, `update collections set name = 'x'`)).rejects.toThrow(/permission denied/)
      await expect(as(user, `delete from collection_places`)).rejects.toThrow(/permission denied/)
    }
  })

  it("signed-out readers still can't see anyone's follows or destinations", async () => {
    await expect(as(null, 'select * from collection_follows')).rejects.toThrow(/permission denied/)
    await expect(as(null, 'select * from destinations')).rejects.toThrow(/permission denied/)
  })
})

describe('add_catalog_place', () => {
  it('creates one linked destination and reuses it on the next call', async () => {
    const kedarnath = await placeId('kedarnath')
    const first = await addCatalog(A, kedarnath, 'wishlist')
    expect(await as(A, 'select status, sacred from destination_status where id = $1', [first])).toEqual([{ status: 'wishlist', sacred: true }])
    const second = await addCatalog(A, kedarnath, 'visited', '2026-06-01')
    expect(second).toBe(first)
    expect(await as(A, 'select status from destination_status where id = $1', [first])).toEqual([{ status: 'visited' }])
    expect(await as(A, 'select count(*)::int as n from destinations where place_id = $1', [kedarnath])).toEqual([{ n: 1 }])
  })

  it('rejects bad status and unknown places', async () => {
    await expect(addCatalog(A, await placeId('somnath'), 'planned')).rejects.toThrow(/status/)
    await expect(addCatalog(A, '00000000-0000-0000-0000-000000000000', 'visited')).rejects.toThrow(/place not found/)
  })

  it("B's save is B's own", async () => {
    await addCatalog(B, await placeId('kedarnath'), 'wishlist')
    expect(await as(B, 'select status from destination_status')).toEqual([{ status: 'wishlist' }])
    expect(await as(A, 'select count(*)::int as n from destinations')).toEqual([{ n: 1 }])
  })
})

describe('link_destination_to_place', () => {
  let aPin: string
  beforeAll(async () => {
    aPin = (await as<{ id: string }>(A, `select public.add_place('Somnath Mandir', 'Gujarat', 'IN', 20.888, 70.401, null, 'visited') as id`))[0].id
  })

  it("B can't link A's destination", async () => {
    await expect(as(B, 'select public.link_destination_to_place($1, $2)', [aPin, await placeId('somnath')])).rejects.toThrow(/not found/)
    expect(await as(A, 'select place_id from destinations where id = $1', [aPin])).toEqual([{ place_id: null }])
  })

  it('the owner links it, and it then counts as sacred', async () => {
    await as(A, 'select public.link_destination_to_place($1, $2)', [aPin, await placeId('somnath')])
    expect(await as(A, 'select sacred from destination_status where id = $1', [aPin])).toEqual([{ sacred: true }])
  })

  it('refuses a second destination for the same site', async () => {
    const other = (await as<{ id: string }>(A, `select public.add_place('Somnath again', null, 'IN', 20.89, 70.40, null, 'wishlist') as id`))[0].id
    await expect(as(A, 'select public.link_destination_to_place($1, $2)', [other, await placeId('somnath')])).rejects.toThrow(/already counted/)
  })
})

describe('Ashtavinayak (migration 0012)', () => {
  it('has all eight temples in their traditional order, each with a source', async () => {
    const rows = await as<{ slug: string; source_reference: string }>(A, `
      select p.slug, p.source_reference from collection_places cp
      join collections c on c.id = cp.collection_id join places p on p.id = cp.place_id
      where c.slug = 'ashtavinayak' order by cp.position`)
    expect(rows.map((r) => r.slug)).toEqual(['mayureshwar-morgaon', 'siddhivinayak-siddhatek', 'ballaleshwar-pali', 'varadavinayak-mahad', 'chintamani-theur', 'girijatmaj-lenyadri', 'vighneshwar-ozar', 'mahaganapati-ranjangaon'])
    expect(rows.every((r) => r.source_reference.length > 0)).toBe(true)
  })
})
