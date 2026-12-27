import { describe, expect, it } from 'vitest'
import { toCsv } from '../stats/csv'
import { classify, MAX_ROWS, parseCsv, parseImport, TEMPLATE } from './parse'

const today = '2026-12-28'

describe('parseCsv', () => {
  it('handles BOM, CRLF, quotes, embedded commas, quotes and line breaks, and blank lines', () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\r\n\r\n"multi\nline",\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
      ['multi\nline', ''],
    ])
  })
  it('round-trips the app writer', () => {
    const rows = [{ a: 'q"uote', b: 'com,ma', c: 'line\r\nbreak' }]
    expect(parseCsv(toCsv(rows))).toEqual([['a', 'b', 'c'], ['q"uote', 'com,ma', 'line\r\nbreak']])
  })
})

describe('parseImport', () => {
  it('reads the template, with case-insensitive aliases and date precision', () => {
    const { rows, errors } = parseImport(TEMPLATE, today)
    expect(errors).toEqual([])
    expect(rows.map((r) => [r.name, r.date, r.precision, r.status])).toEqual([
      ['Rishikesh', '2024-03-15', 'day', 'visited'],
      ['Hampi, Group of Monuments', '2019-11-01', 'month', 'visited'],
      ['Kyoto', null, 'unknown', 'wishlist'],
    ])
    const alt = parseImport('NAME,Latitude,LNG,Country_Code,State,Visited_On\n Goa ,15.5,73.8,in,,2018\n', today)
    expect(alt.rows[0]).toMatchObject({ row: 2, name: 'Goa', countryCode: 'IN', region: null, date: '2018-01-01', precision: 'year' })
  })

  it('lists each invalid row with its row number and the reason', () => {
    const csv = ['name,lat,lon,country,date,status', ',1,1,IN,,', `${'x'.repeat(201)},1,1,IN,,`, 'A,91,1,IN,,', 'B,1,abc,IN,,', 'C,1,1,IND,,', 'D,,1,IN,,', 'E,1,1,IN,2027-01-01,', 'F,1,1,IN,2020-02-30,', 'G,1,1,IN,,planned', 'H,1,1,IN,,'].join('\n')
    const { rows, errors } = parseImport(csv, today)
    expect(rows.map((r) => [r.row, r.name])).toEqual([[11, 'H']])
    expect(errors.map((e) => e.row)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(errors[0].message).toMatch(/Name is empty/)
    expect(errors[3].message).toMatch(/Longitude/)
    expect(errors[5].message).toMatch(/Latitude/) // empty is not zero
  })

  it("accepts the app's own destinations export, skipping archived places", () => {
    const csv = toCsv([
      { id: 'u1', user_id: 'u', name: 'Kedarnath', region: null, country_code: 'IN', lat: 30.73, lon: 79.07, osm_ref: 'N1', created_at: 'x', archived_at: null },
      { id: 'u2', user_id: 'u', name: 'Old', region: null, country_code: 'IN', lat: 1, lon: 1, osm_ref: null, created_at: 'x', archived_at: '2026-01-01' },
    ])
    const { rows, errors } = parseImport(csv, today)
    expect(rows.map((r) => r.name)).toEqual(['Kedarnath'])
    expect(errors).toEqual([{ row: 3, message: 'Archived in the export' }])
  })

  it('refuses missing columns and too many rows', () => {
    expect(parseImport('name,lat\nA,1\n', today).fatal).toMatch(/Missing columns: lon, country/)
    expect(parseImport('', today).fatal).toMatch(/empty/)
    const big = 'name,lat,lon,country\n' + 'A,1,1,IN\n'.repeat(MAX_ROWS + 1)
    expect(parseImport(big, today).fatal).toMatch(/limit/)
  })
})

describe('classify', () => {
  it('marks places already on the map, then duplicates within the file', () => {
    const { rows } = parseImport('name,lat,lon,country\nNear,30.0001,78,IN\nNew,10,10,IN\nAgain,10.001,10,IN\nFar,10.01,10,IN\n', today)
    expect(classify(rows, [{ name: 'Home', lat: 30, lon: 78 }])).toEqual([
      { kind: 'existing', name: 'Home' },
      { kind: 'new' },
      { kind: 'duplicate', row: 3 },
      { kind: 'new' },
    ])
  })
})
