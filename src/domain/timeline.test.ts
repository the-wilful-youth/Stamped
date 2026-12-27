import { expect, test } from 'vitest'
import { groupByYear, sortTimeline, timelineLabel, type Dated } from './timeline'

const v = (id: string, startDate: string | null, precision: Dated['precision']) => ({ id, startDate, precision })

test('year-only sorts at the start of its year, months at the 1st, unknown last', () => {
  const sorted = sortTimeline([
    v('unknown', null, 'unknown'),
    v('mar15', '2019-03-15', 'day'),
    v('year', '2019-07-01', 'year'), // stored mid-year, still sorts as 1 Jan 2019
    v('mar', '2019-03-20', 'month'),
    v('2018', '2018-12-31', 'day'),
  ])
  expect(sorted.map((x) => x.id)).toEqual(['2018', 'year', 'mar', 'mar15', 'unknown'])
})

test('labels show only the recorded precision', () => {
  expect(timelineLabel(v('a', '2019-07-01', 'year'))).toBe('2019')
  expect(timelineLabel(v('a', '2019-03-20', 'month'))).toBe('Mar 2019')
  expect(timelineLabel(v('a', null, 'unknown'))).toBe('Date not recorded')
})

test('groups by year with undated at the end', () => {
  const groups = groupByYear([v('u', null, 'unknown'), v('b', '2020-01-02', 'day'), v('a', '2019-05-01', 'year')])
  expect(groups.map((g) => [g.year, g.items.map((x) => x.id)])).toEqual([['2019', ['a']], ['2020', ['b']], ['Undated', ['u']]])
})
