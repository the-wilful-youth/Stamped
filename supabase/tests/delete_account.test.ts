import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
let db: Awaited<ReturnType<typeof makeDb>>['db']

const seed = async (user: string, name: string, osm: string) => {
  await as(user, `select public.add_place($1, null, 'IN', 30, 78, $2, 'visited', '2026-01-01')`, [name, osm])
  await as(user, `insert into trips (name) values ('Trip of ' || $1)`, [name])
  await as(user, `insert into photos (original_name) values ('p.jpg')`)
  await as(user, `insert into memories (title) values ('m')`)
}

beforeAll(async () => {
  ;({ as, db } = await makeDb())
  await seed(A, 'Rishikesh', 'N1')
  await seed(B, 'Haridwar', 'N2')
})

describe('delete_my_account', () => {
  it('signed-out callers cannot run it', async () => {
    await expect(as(null, 'select public.delete_my_account()')).rejects.toThrow(/permission denied/)
  })

  it("removes the caller's login and every row of theirs, and nothing of anyone else's", async () => {
    await as(A, 'select public.delete_my_account()')
    expect((await db.query('select id from auth.users')).rows).toEqual([{ id: B }])
    for (const t of ['destinations', 'visits', 'trips', 'photos', 'memories']) {
      const rows = (await db.query<{ user_id: string }>(`select user_id from public.${t}`)).rows
      expect(rows.length, t).toBeGreaterThan(0)
      expect(rows.every((r) => r.user_id === B), t).toBe(true)
    }
  })
})
