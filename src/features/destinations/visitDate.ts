import type { DatePrecision } from '../../domain/dates'

const formats: Record<Exclude<DatePrecision, 'unknown'>, [RegExp, string]> = {
  day: [/^\d{4}-\d{2}-\d{2}$/, ''],
  month: [/^\d{4}-\d{2}$/, '-01'],
  year: [/^\d{4}$/, '-01-01'],
}

/**
 * Turns form input into the stored start_date: month and year visits store their first day, unknown stores null
 * (the DB requires precision 'unknown' exactly when the date is null). Returns undefined if the input is invalid or in the future.
 */
export function toStartDate(precision: DatePrecision, value: string, today: string): string | null | undefined {
  if (precision === 'unknown') return null
  const [re, suffix] = formats[precision]
  const v = value.trim()
  if (!re.test(v)) return undefined
  const date = v + suffix
  const [y, m, d] = date.split('-').map(Number)
  const real = new Date(Date.UTC(y, m - 1, d))
  if (real.getUTCFullYear() !== y || real.getUTCMonth() !== m - 1 || real.getUTCDate() !== d || y < 1900) return undefined
  return date > today ? undefined : date
}
