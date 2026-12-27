// visits.tags / visits.companions from 0015: the CHECK backstop and owner-only access.
import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
let visit: string

const setTags = (user: string, tags: string[]) => as(user, 'update visits set tags = $1 where id = $2 returning tags', [tags, visit])

beforeAll(async () => {
  ;({ as } = await makeDb())
  const [d] = await as<{ id: string }>(A, `insert into destinations (name, country_code, lat, lon) values ('Hampi', 'IN', 15, 76) returning id`)
  visit = (await as<{ id: string }>(A, 'insert into visits (destination_id) values ($1) returning id', [d.id]))[0].id
})

describe('visit tags', () => {
  it('defaults to an empty list and accepts valid tags', async () => {
    expect(await as(A, 'select tags, companions from visits')).toEqual([{ tags: [], companions: null }])
    expect(await setTags(A, ['solo', 'road trip'])).toEqual([{ tags: ['solo', 'road trip'] }])
    expect(await setTags(A, Array.from({ length: 10 }, (_, i) => `t${i}`))).toHaveLength(1)
    expect(await setTags(A, ['x'.repeat(30)])).toHaveLength(1)
  })

  it.each([
    ['upper case', ['Solo']],
    ['untrimmed', [' solo']],
    ['empty', ['']],
    ['too long', ['x'.repeat(31)]],
    ['more than 10', Array.from({ length: 11 }, (_, i) => `t${i}`)],
    ['duplicates', ['solo', 'solo']],
  ])('rejects %s', async (_, tags) => {
    await expect(setTags(A, tags)).rejects.toThrow(/visits_tags_valid/)
  })

  it('rejects a null tag', async () => {
    await expect(as(A, `update visits set tags = array['solo', null] where id = $1`, [visit])).rejects.toThrow(/visits_tags_valid/)
  })

  it('limits companions to 200 characters', async () => {
    expect(await as(A, 'update visits set companions = $1 where id = $2 returning id', ['a'.repeat(200), visit])).toHaveLength(1)
    await expect(as(A, 'update visits set companions = $1 where id = $2', ['a'.repeat(201), visit])).rejects.toThrow(/visits_companions_len/)
  })

  it("B can't read or change A's tags", async () => {
    expect(await as(B, 'select tags from visits')).toEqual([])
    expect(await setTags(B, ['work'])).toEqual([])
  })
})
