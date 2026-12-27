import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']
let listA: string
let destA: string
let destB: string

const newDest = async (user: string, name: string) =>
  (await as<{ id: string }>(user, `insert into destinations (name, country_code, lat, lon) values ($1, 'IN', 19, 73) returning id`, [name]))[0].id

beforeAll(async () => {
  ;({ as } = await makeDb())
  destA = await newDest(A, 'Raigad Fort')
  destB = await newDest(B, 'Sinhagad Fort')
  listA = (await as<{ id: string }>(A, `insert into user_lists (name) values ('Forts of Maharashtra') returning id`))[0].id
})

describe('user_lists', () => {
  it('holds the owner’s own places, once each', async () => {
    await as(A, 'insert into user_list_items (list_id, destination_id) values ($1, $2)', [listA, destA])
    await expect(as(A, 'insert into user_list_items (list_id, destination_id) values ($1, $2)', [listA, destA])).rejects.toThrow(/duplicate/)
    expect(await as(A, 'select destination_id from user_list_items')).toEqual([{ destination_id: destA }])
  })

  it('rejects blank or over-long names', async () => {
    await expect(as(A, `insert into user_lists (name) values ('  ')`)).rejects.toThrow(/check/)
    await expect(as(A, `insert into user_lists (name) values ($1)`, ['x'.repeat(81)])).rejects.toThrow(/check/)
  })

  it("won't let a user add another user's place, or add to another user's list", async () => {
    await expect(as(A, 'insert into user_list_items (list_id, destination_id) values ($1, $2)', [listA, destB])).rejects.toThrow()
    await expect(as(B, 'insert into user_list_items (list_id, destination_id) values ($1, $2)', [listA, destB])).rejects.toThrow()
  })

  it("are private: B can't see, rename or delete A's list; anon is denied", async () => {
    expect(await as(B, 'select * from user_lists')).toEqual([])
    expect(await as(B, 'select * from user_list_items')).toEqual([])
    await as(B, `update user_lists set name = 'mine' where id = $1`, [listA])
    await as(B, 'delete from user_lists where id = $1', [listA])
    expect(await as(A, 'select name from user_lists')).toEqual([{ name: 'Forts of Maharashtra' }])
    await expect(as(null, 'select * from user_lists')).rejects.toThrow(/permission denied/)
    await expect(as(null, 'select * from user_list_items')).rejects.toThrow(/permission denied/)
  })

  it('deleting a list removes its items but not the places', async () => {
    await as(A, 'delete from user_lists where id = $1', [listA])
    expect(await as(A, 'select * from user_list_items')).toEqual([])
    expect(await as(A, 'select id from destinations')).toEqual([{ id: destA }])
  })
})
