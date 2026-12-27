import { formatVisitDate, type DatePrecision } from './dates'

export interface Dated {
  startDate: string | null
  precision: DatePrecision
}

/** Where a visit sits in time: a year-only date at 1 Jan, a month at the 1st, unknown nowhere (null). */
export function sortKey({ startDate, precision }: Dated): string | null {
  if (!startDate || precision === 'unknown') return null
  if (precision === 'year') return `${startDate.slice(0, 4)}-01-01`
  if (precision === 'month') return `${startDate.slice(0, 7)}-01`
  return startDate
}

/** Oldest first, undated last. Stable, so equal dates keep their input order. */
export function sortTimeline<T extends Dated>(visits: T[]): T[] {
  return visits
    .map((v) => ({ v, k: sortKey(v) }))
    .sort((a, b) => (a.k === b.k ? 0 : a.k === null ? 1 : b.k === null ? -1 : a.k < b.k ? -1 : 1))
    .map((x) => x.v)
}

export const timelineLabel = (v: Dated) => formatVisitDate(v.startDate, v.precision)

/** Sorted visits grouped under their year; undated ones under 'Undated' at the end. */
export function groupByYear<T extends Dated>(visits: T[]): { year: string; items: T[] }[] {
  const groups: { year: string; items: T[] }[] = []
  for (const v of sortTimeline(visits)) {
    const year = sortKey(v)?.slice(0, 4) ?? 'Undated'
    if (groups.at(-1)?.year !== year) groups.push({ year, items: [] })
    groups.at(-1)!.items.push(v)
  }
  return groups
}
