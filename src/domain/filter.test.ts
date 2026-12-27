import { expect, test } from 'vitest'
import { applyFilters, buildVisitMeta, normalizeTag, tagCounts } from './filter'
import type { MapDestination, MapFilters } from './types'

const d = (id: string, status: MapDestination['status'], sacred = false): MapDestination =>
  ({ id, name: id, region: null, countryCode: 'IN', lat: 0, lon: 0, status, sacred })
const all = [d('a', 'visited'), d('b', 'planned', true), d('c', 'wishlist'), d('d', 'visited', true)]
const ids = (xs: MapDestination[]) => xs.map((x) => x.id)

test('empty status set shows everything', () => {
  expect(ids(applyFilters(all, { statuses: new Set(), sacredOnly: false }))).toEqual(['a', 'b', 'c', 'd'])
})

test('single status', () => {
  expect(ids(applyFilters(all, { statuses: new Set(['visited']), sacredOnly: false }))).toEqual(['a', 'd'])
})

test('sacredOnly, alone and combined with a status', () => {
  expect(ids(applyFilters(all, { statuses: new Set(), sacredOnly: true }))).toEqual(['b', 'd'])
  expect(ids(applyFilters(all, { statuses: new Set(['planned']), sacredOnly: true }))).toEqual(['b'])
})

const meta = buildVisitMeta([
  { destinationId: 'a', startDate: '2018-05-01', precision: 'day', tags: ['solo'] },
  { destinationId: 'a', startDate: '2015-01-01', precision: 'year', tags: ['trek', 'solo'] },
  { destinationId: 'b', startDate: null, precision: 'unknown', tags: ['family'] },
  { destinationId: 'd', startDate: '2021-03-01', precision: 'month', tags: [] },
])
const f = (extra: Partial<MapFilters>): MapFilters => ({ statuses: new Set(), sacredOnly: false, ...extra })

test('buildVisitMeta collects tags and the earliest dated year', () => {
  expect(meta.get('a')).toEqual({ tags: new Set(['solo', 'trek']), firstYear: 2015 })
  expect(meta.get('b')).toEqual({ tags: new Set(['family']), firstYear: null })
})

test('tag filter: any visit with any selected tag', () => {
  expect(ids(applyFilters(all, f({ tags: new Set(['trek']) }), meta))).toEqual(['a'])
  expect(ids(applyFilters(all, f({ tags: new Set(['trek', 'family']) }), meta))).toEqual(['a', 'b'])
  expect(ids(applyFilters(all, f({ tags: new Set() }), meta))).toEqual(['a', 'b', 'c', 'd'])
  expect(ids(applyFilters(all, f({ tags: new Set(['family']), sacredOnly: true }), meta))).toEqual(['b'])
})

test('year filter: first dated visit in or before the year; undated and unvisited only under All', () => {
  expect(ids(applyFilters(all, f({ year: 2014 }), meta))).toEqual([])
  expect(ids(applyFilters(all, f({ year: 2015 }), meta))).toEqual(['a'])
  expect(ids(applyFilters(all, f({ year: 2026 }), meta))).toEqual(['a', 'd'])
  expect(ids(applyFilters(all, f({ year: null }), meta))).toEqual(['a', 'b', 'c', 'd'])
})

test('tagCounts counts visits per tag, most used first', () => {
  expect(tagCounts([{ tags: ['solo', 'trek'] }, { tags: ['solo'] }, { tags: ['family'] }])).toEqual([['solo', 2], ['family', 1], ['trek', 1]])
})

test('normalizeTag', () => {
  expect(normalizeTag('  Road   Trip ')).toBe('road trip')
  expect(normalizeTag('   ')).toBe('')
  expect(normalizeTag('x'.repeat(40))).toHaveLength(30)
})
