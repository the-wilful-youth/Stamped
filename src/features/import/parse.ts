import type { DatePrecision } from '../../domain/dates'
import { distanceKm } from '../../domain/progress'
import { toStartDate } from '../destinations/visitDate'

export const MAX_BYTES = 5 * 1024 ** 2
export const MAX_ROWS = 2000
export const NEAR_KM = 0.2

export interface ImportRow {
  row: number // record number in the file; the header is row 1
  name: string
  region: string | null
  countryCode: string
  lat: number
  lon: number
  status: 'visited' | 'wishlist'
  date: string | null // stored start_date: month and year visits store their first day
  precision: DatePrecision
}

export interface RowError {
  row: number
  message: string
}

/** RFC 4180 records: quoted fields may hold commas, doubled quotes and line breaks; CRLF or LF; a leading BOM is dropped. Blank lines are skipped. */
export function parseCsv(text: string): string[][] {
  const s = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  const records: string[][] = []
  let rec: string[] = []
  let field = ''
  let quoted = false
  const endRecord = () => {
    rec.push(field)
    if (rec.length > 1 || rec[0] !== '') records.push(rec)
    rec = []
    field = ''
  }
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c !== '"') field += c
      else if (s[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ',') {
      rec.push(field)
      field = ''
    } else if (c === '\n') endRecord()
    else if (c !== '\r') field += c
  }
  if (field !== '' || rec.length > 0) endRecord()
  return records
}

const aliases: Record<string, string[]> = {
  name: ['name'],
  lat: ['lat', 'latitude'],
  lon: ['lon', 'lng', 'longitude'],
  country: ['country', 'country_code'],
  region: ['region', 'state'],
  date: ['date', 'visited_on'],
  status: ['status'],
  archived: ['archived_at'], // the app's own destinations.csv export
}

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/

/** Parses and validates a CSV against the same rules the database enforces. Invalid rows come back as errors and are never sent. */
export function parseImport(text: string, today: string): { rows: ImportRow[]; errors: RowError[]; fatal?: string } {
  const [header, ...records] = parseCsv(text)
  if (!header) return { rows: [], errors: [], fatal: 'The file is empty.' }
  const names = header.map((h) => h.trim().toLowerCase())
  const col = Object.fromEntries(Object.entries(aliases).map(([k, as]) => [k, names.findIndex((n) => as.includes(n))]))
  const missing = ['name', 'lat', 'lon', 'country'].filter((k) => col[k] < 0)
  if (missing.length) return { rows: [], errors: [], fatal: `Missing column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}. Download the template to see the format.` }
  if (records.length > MAX_ROWS) return { rows: [], errors: [], fatal: `The file has ${records.length.toLocaleString('en-IN')} rows; the limit is ${MAX_ROWS.toLocaleString('en-IN')}. Split it into smaller files.` }

  const rows: ImportRow[] = []
  const errors: RowError[] = []
  records.forEach((r, i) => {
    const row = i + 2
    const get = (k: string) => (col[k] >= 0 ? (r[col[k]] ?? '').trim() : '')
    const fail = (message: string) => errors.push({ row, message })
    const name = get('name')
    const region = get('region')
    const country = get('country').toUpperCase()
    const [latS, lonS] = [get('lat'), get('lon')]
    const status = (get('status').toLowerCase() || 'visited') as ImportRow['status']
    const dateS = get('date')
    if (get('archived')) return fail('Archived in the export')
    if (name.length < 1 || name.length > 200) return fail(name ? 'Name is longer than 200 characters' : 'Name is empty')
    if (region.length > 200) return fail('Region is longer than 200 characters')
    if (!/^[A-Z]{2}$/.test(country)) return fail('Country must be a 2-letter code, like IN')
    const lat = Number(latS)
    const lon = Number(lonS)
    if (!NUMBER.test(latS) || lat < -90 || lat > 90) return fail('Latitude must be a number from -90 to 90')
    if (!NUMBER.test(lonS) || lon < -180 || lon > 180) return fail('Longitude must be a number from -180 to 180')
    if (status !== 'visited' && status !== 'wishlist') return fail('Status must be visited or wishlist')
    let date: string | null = null
    let precision: DatePrecision = 'unknown'
    if (dateS && status === 'visited') {
      precision = dateS.length === 4 ? 'year' : dateS.length === 7 ? 'month' : 'day'
      date = toStartDate(precision, dateS, today) ?? null
      if (!date) return fail('Date must be YYYY-MM-DD, YYYY-MM or YYYY, from 1900 up to today')
    }
    rows.push({ row, name, region: region || null, countryCode: country, lat, lon, status, date, precision })
  })
  return { rows, errors }
}

export type Match = { kind: 'new' } | { kind: 'existing'; name: string } | { kind: 'duplicate'; row: number }

/** Flags rows within 200 m of a place already on the map, or of an earlier row in the file. Suggestions only: the user decides. */
export function classify(rows: ImportRow[], existing: { name: string; lat: number; lon: number }[]): Match[] {
  return rows.map((r, i) => {
    const near = existing.find((d) => distanceKm(r, d) <= NEAR_KM)
    if (near) return { kind: 'existing', name: near.name }
    const earlier = rows.slice(0, i).find((e) => distanceKm(r, e) <= NEAR_KM)
    return earlier ? { kind: 'duplicate', row: earlier.row } : { kind: 'new' }
  })
}

export const TEMPLATE = [
  'name,lat,lon,country,region,date,status',
  'Rishikesh,30.0869,78.2676,IN,Uttarakhand,2024-03-15,visited',
  '"Hampi, Group of Monuments",15.335,76.46,IN,Karnataka,2019-11,visited',
  'Kyoto,35.0116,135.7681,JP,,,wishlist',
].join('\r\n') + '\r\n'
