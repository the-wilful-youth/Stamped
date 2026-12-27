import { expect, test } from 'vitest'
import { applyFilters } from './filter'
import type { MapDestination } from './types'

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
