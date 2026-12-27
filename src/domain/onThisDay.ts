import type { DatePrecision } from './dates'

export interface DatedVisit {
  id: string
  startDate: string | null // YYYY-MM-DD
  precision: DatePrecision
}

/**
 * Visits on today's month and day in earlier years, newest first. Only day-precision dates count: a visit
 * known only as "2019" or "Mar 2019" can't be said to have happened today. A 29 Feb visit shows only in
 * leap years (shortcut: it never moves to 28 Feb; change here if anyone asks).
 */
export function onThisDay<V extends DatedVisit>(visits: V[], today: Date): (V & { yearsAgo: number })[] {
  const md = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const year = today.getFullYear()
  return visits
    .filter((v) => v.precision === 'day' && v.startDate && v.startDate.slice(5) === md && Number(v.startDate.slice(0, 4)) < year)
    .map((v) => ({ ...v, yearsAgo: year - Number(v.startDate!.slice(0, 4)) }))
    .sort((a, b) => a.yearsAgo - b.yearsAgo)
}
