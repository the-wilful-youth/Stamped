import { beforeAll, describe, expect, it } from 'vitest'
import { A, B, makeDb } from './harness'

let as: Awaited<ReturnType<typeof makeDb>>['as']

beforeAll(async () => {
  ;({ as } = await makeDb())
})

const imp = (user: string | null, args: unknown[]) => as(user, 'select public.import_place($1, $2, $3, $4, $5, $6, $7, $8) as id', args)

describe('import_place', () => {
  it('signed-out callers cannot run it', async () => {
    await expect(imp(null, ['X', null, 'IN', 1, 1, 'visited', null, 'unknown'])).rejects.toThrow(/permission denied/)
  })

  it('keeps month precision, and undated visits become unknown', async () => {
    await imp(A, ['Goa', ' ', 'in', 15.5, 73.8, 'visited', '2019-10-01', 'month'])
    await imp(A, ['Ooty', null, 'IN', 11.4, 76.7, 'visited', null, 'day'])
    const rows = await as(A, `select d.name, d.region, d.country_code, v.start_date::text, v.date_precision from destinations d join visits v on v.destination_id = d.id order by d.name`)
    expect(rows).toEqual([
      { name: 'Goa', region: null, country_code: 'IN', start_date: '2019-10-01', date_precision: 'month' },
      { name: 'Ooty', region: null, country_code: 'IN', start_date: null, date_precision: 'unknown' },
    ])
  })

  it('wishlists, stays owner-only, and enforces the table checks', async () => {
    await imp(B, ['Leh', 'Ladakh', 'IN', 34.1, 77.5, 'wishlist', null, 'unknown'])
    expect(await as(B, 'select status from destination_status')).toEqual([{ status: 'wishlist' }])
    expect(await as(A, `select 1 from destinations where name = 'Leh'`)).toEqual([])
    await expect(imp(A, ['Bad', null, 'IN', 91, 0, 'visited', null, 'unknown'])).rejects.toThrow(/check/)
    await expect(imp(A, ['Bad', null, 'IN', 1, 0, 'planned', null, 'unknown'])).rejects.toThrow(/status/)
  })
})
