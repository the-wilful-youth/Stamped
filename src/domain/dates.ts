export type DatePrecision = 'day' | 'month' | 'year' | 'unknown'

/** A visit date shown only as precisely as it was recorded: "2 Oct 2026", "Oct 2026", "2026" or "Date not recorded". */
export function formatVisitDate(date: string | null, precision: DatePrecision): string {
  if (!date || precision === 'unknown') return 'Date not recorded'
  const [y, m, d] = date.split('-').map(Number)
  const utc = new Date(Date.UTC(y, m - 1, d)) // build in UTC and format in UTC, so no timezone shifts the day
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { ...o, timeZone: 'UTC' }).format(utc)
  if (precision === 'year') return String(y)
  if (precision === 'month') return fmt({ month: 'short', year: 'numeric' })
  return fmt({ day: 'numeric', month: 'short', year: 'numeric' })
}
