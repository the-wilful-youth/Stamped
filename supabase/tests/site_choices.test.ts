import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
const id = async (slug: string) => (await as<{ id: string }>(A, 'select id from places where slug = $1', [slug]))[0].id

beforeAll(async () => {
  ;({ as } = await makeDb())
})

describe('contested site alternatives', () => {
  it('are linked to their listed site and belong to no list, so list totals are unchanged', async () => {
    const rows = await as<{ slug: string; primary: string }>(A, `select a.slug, p.slug as primary from places a join places p on p.id = a.alternative_of order by a.slug`)
    expect(rows).toContainEqual({ slug: 'parli-vaijnath', primary: 'vaidyanath' })
    expect(rows).toContainEqual({ slug: 'aundha-nagnath', primary: 'nageshwar' })
    expect(await as(A, `select 1 from collection_places cp join places p on p.id = cp.place_id where p.alternative_of is not null`)).toEqual([])
    const [{ n }] = await as<{ n: number }>(A, `select count(*)::int as n from collection_places cp join collections c on c.id = cp.collection_id where c.slug = '12-jyotirlingas'`)
    expect(n).toBe(12)
  })
})

describe('site_choices', () => {
  it('accepts the site itself or one of its alternatives, and nothing else', async () => {
    const [vaidyanath, parli, aundha] = [await id('vaidyanath'), await id('parli-vaijnath'), await id('aundha-nagnath')]
    await as(A, 'insert into site_choices (place_id, chosen_id) values ($1, $2)', [vaidyanath, parli])
    await as(A, 'update site_choices set chosen_id = $1 where place_id = $1', [vaidyanath])
    await expect(as(A, 'update site_choices set chosen_id = $1 where place_id = $2', [aundha, vaidyanath])).rejects.toThrow(/not an alternative/)
  })

  it("are private: B can't see or change A's choice", async () => {
    const [vaidyanath, baijnath] = [await id('vaidyanath'), await id('baijnath-himachal')]
    expect(await as(B, 'select * from site_choices')).toEqual([])
    await as(B, 'update site_choices set chosen_id = $1 where place_id = $2', [baijnath, vaidyanath])
    expect(await as(A, 'select chosen_id from site_choices where place_id = $1', [vaidyanath])).toEqual([{ chosen_id: vaidyanath }])
    await expect(as(null, 'select * from site_choices')).rejects.toThrow(/permission denied/)
  })
})
