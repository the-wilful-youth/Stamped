import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']

beforeAll(async () => {
  ;({ as } = await makeDb())
})

describe('profiles.last_export_at', () => {
  it('upserts without an existing profile row, as ExportSection does', async () => {
    const upsert = `insert into profiles (last_export_at) values ($1) on conflict (user_id) do update set last_export_at = excluded.last_export_at`
    await as(A, upsert, ['2026-01-01T00:00:00Z'])
    await as(A, upsert, ['2026-06-01T00:00:00Z'])
    const rows = await as<{ last_export_at: Date }>(A, 'select last_export_at from profiles')
    expect(rows.map((r) => new Date(r.last_export_at).toISOString())).toEqual(['2026-06-01T00:00:00.000Z'])
  })

  it("is private: B can't see or change A's", async () => {
    expect(await as(B, 'select * from profiles')).toEqual([])
    await as(B, `update profiles set last_export_at = now() where user_id = '${A}'`)
    const [row] = await as<{ last_export_at: Date }>(A, 'select last_export_at from profiles')
    expect(new Date(row.last_export_at).toISOString()).toBe('2026-06-01T00:00:00.000Z')
    await expect(as(null, 'select * from profiles')).rejects.toThrow(/permission denied/)
  })
})
