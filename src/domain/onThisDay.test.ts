import { describe, expect, it } from 'vitest'
import { onThisDay } from './onThisDay'

const v = (id: string, startDate: string | null, precision: 'day' | 'month' | 'year' | 'unknown' = 'day') => ({ id, startDate, precision })
const today = new Date(2026, 11, 28) // 28 Dec 2026, local time

describe('onThisDay', () => {
  it('returns same-day visits from earlier years, newest first, with years ago', () => {
    const r = onThisDay([v('a', '2019-12-28'), v('b', '2025-12-28'), v('c', '2025-12-27')], today)
    expect(r.map((x) => [x.id, x.yearsAgo])).toEqual([['b', 1], ['a', 7]])
  })

  it("ignores today's own visits and imprecise or undated ones", () => {
    expect(onThisDay([v('today', '2026-12-28'), v('m', '2025-12-01', 'month'), v('y', '2025-01-01', 'year'), v('u', null, 'unknown')], today)).toEqual([])
  })

  it('shows 29 Feb visits only in leap years', () => {
    const leap = v('l', '2020-02-29')
    expect(onThisDay([leap], new Date(2024, 1, 29))).toHaveLength(1)
    expect(onThisDay([leap], new Date(2025, 1, 28))).toHaveLength(0)
  })
})
