import { expect, test } from 'vitest'
import { formatVisitDate } from './dates'

test('shows a date only as precisely as it was recorded', () => {
  expect(formatVisitDate('2026-10-02', 'day')).toBe('2 Oct 2026')
  expect(formatVisitDate('2026-10-01', 'month')).toBe('Oct 2026')
  expect(formatVisitDate('2019-01-01', 'year')).toBe('2019')
  expect(formatVisitDate(null, 'unknown')).toBe('Date not recorded')
  expect(formatVisitDate('2026-10-02', 'unknown')).toBe('Date not recorded')
})

test('the first of a month never slips to the previous day', () => {
  expect(formatVisitDate('2026-01-01', 'day')).toBe('1 Jan 2026')
})
