import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
let tripA: string
let destA: string

beforeAll(async () => {
  ;({ as } = await makeDb())
  destA = (await as<{ id: string }>(A, `select public.add_place('Kedarnath', 'Uttarakhand', 'IN', 30.73, 79.07, 'N1', 'visited', '2026-10-02') as id`))[0].id
  tripA = (await as<{ id: string }>(A, `insert into public.trips (name, status) values ('Yatra', 'planned') returning id`))[0].id
})

describe('migration 0019: place notes, trip checklist, and storage provider', () => {
  it('stores owner-only best_time_notes on destinations', async () => {
    await as(A, `update public.destinations set best_time_notes = 'Open May–Oct; closed in winter.' where id = $1`, [destA])
    expect(await as(A, `select best_time_notes from public.destinations where id = $1`, [destA])).toEqual([
      { best_time_notes: 'Open May–Oct; closed in winter.' },
    ])
    expect(await as(B, `select best_time_notes from public.destinations where id = $1`, [destA])).toEqual([])
  })

  it('keeps trip_checklist_items private and enforces trip ownership via composite FK', async () => {
    const item = (await as<{ id: string }>(A, `insert into public.trip_checklist_items (trip_id, text) values ($1, 'Rain jacket') returning id`, [tripA]))[0].id
    await as(A, `update public.trip_checklist_items set done = true where id = $1`, [item])
    expect(await as(A, `select text, done from public.trip_checklist_items where trip_id = $1`, [tripA])).toEqual([
      { text: 'Rain jacket', done: true },
    ])
    expect(await as(B, `select * from public.trip_checklist_items`)).toEqual([])
    await expect(as(B, `insert into public.trip_checklist_items (trip_id, text) values ($1, 'Injected')`, [tripA])).rejects.toThrow()
    await expect(as(null, `select * from public.trip_checklist_items`)).rejects.toThrow(/permission denied/)
  })

  it('defaults photos.storage_provider to supabase and rejects unknown values', async () => {
    await as(A, `insert into public.photos (id, sha256, original_ext, size_bytes, width, height) values ('00000000-0000-0000-0000-000000000001', repeat('a', 64), 'jpg', 100, 10, 10)`)
    expect(await as(A, `select storage_provider, drive_file_id from public.photos`)).toEqual([
      { storage_provider: 'supabase', drive_file_id: null },
    ])
    await expect(
      as(A, `insert into public.photos (sha256, original_ext, size_bytes, width, height, storage_provider) values (repeat('b', 64), 'jpg', 100, 10, 10, 's3')`),
    ).rejects.toThrow(/check constraint/)
  })
})
