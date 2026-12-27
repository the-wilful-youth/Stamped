import { expect, test } from 'vitest'
import { toStartDate } from './visitDate'

const today = '2026-12-27'

test('stores the first day for month and year visits, null for unknown', () => {
  expect(toStartDate('day', '2026-10-02', today)).toBe('2026-10-02')
  expect(toStartDate('month', '2026-10', today)).toBe('2026-10-01')
  expect(toStartDate('year', '2019', today)).toBe('2019-01-01')
  expect(toStartDate('unknown', 'anything', today)).toBeNull()
})

test('rejects malformed, impossible and future dates', () => {
  expect(toStartDate('day', '', today)).toBeUndefined()
  expect(toStartDate('day', '2026-02-30', today)).toBeUndefined()
  expect(toStartDate('year', '26', today)).toBeUndefined()
  expect(toStartDate('day', '2026-12-28', today)).toBeUndefined()
  expect(toStartDate('month', '2026-12', today)).toBe('2026-12-01') // the current month is fine
})
