import { readFileSync } from 'node:fs'
import { geoContains } from 'd3-geo'
import type { FeatureCollection } from 'geojson'
import { feature } from 'topojson-client'
import type { Topology } from 'topojson-specification'
import { expect, test } from 'vitest'
import { canonicalState, INDIA_STATES, visitedIndianStates } from './indiaStates'

test('28 states and 8 UTs', () => {
  expect(INDIA_STATES).toHaveLength(36)
  expect(new Set(INDIA_STATES).size).toBe(36)
})

test.each([
  ['Uttarakhand', 'Uttarakhand'],
  ['  uttarakhand ', 'Uttarakhand'],
  ['Orissa', 'Odisha'],
  ['Uttaranchal', 'Uttarakhand'],
  ['NCT of Delhi', 'Delhi'],
  ['National Capital Territory of Delhi', 'Delhi'],
  ['Pondicherry', 'Puducherry'],
  ['Jammu & Kashmir', 'Jammu and Kashmir'],
  ['J&K', 'Jammu and Kashmir'],
  ['Ladakh', 'Ladakh'],
  ['Andaman & Nicobar', 'Andaman and Nicobar Islands'],
  ['Dadra and Nagar Haveli', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['Daman & Diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['Dadra and Nagar Haveli and Daman and Diu', 'Dadra and Nagar Haveli and Daman and Diu'],
  ['Chandigarh UT', 'Chandigarh'],
  ['Tamil Nadu', 'Tamil Nadu'],
])('%s → %s', (input, want) => expect(canonicalState(input)).toBe(want))

test('unknown or empty is null', () => {
  expect(canonicalState('Kyoto')).toBeNull()
  expect(canonicalState('')).toBeNull()
  expect(canonicalState(null)).toBeNull()
})

test('every boundary-file feature resolves to a distinct state/UT', () => {
  const topo = JSON.parse(readFileSync('public/geo/india-states.topo.json', 'utf8')) as { objects: { states: { geometries: { properties: { name: string } }[] } } }
  const names = topo.objects.states.geometries.map((g) => canonicalState(g.properties.name))
  expect(new Set(names)).toEqual(new Set(INDIA_STATES))
})

test('visited only, India only, distinct', () => {
  expect(
    visitedIndianStates([
      { region: 'Orissa', countryCode: 'IN', status: 'visited' },
      { region: 'Odisha', countryCode: 'IN', status: 'visited' },
      { region: 'Goa', countryCode: 'IN', status: 'wishlist' },
      { region: 'Kerala', countryCode: 'NP', status: 'visited' },
      { region: 'Delhi', countryCode: 'IN', status: 'visited' },
    ]),
  ).toEqual(['Odisha', 'Delhi'])
})

test("boundaries follow India's official map", () => {
  const topo = JSON.parse(readFileSync('public/geo/india-states.topo.json', 'utf8')) as Topology
  const fc = feature(topo, topo.objects.states) as unknown as FeatureCollection
  const at = (p: [number, number]) => fc.features.filter((f) => geoContains(f, p)).map((f) => canonicalState(f.properties?.name))
  expect(at([74.31, 35.92])).toEqual(['Ladakh']) // Gilgit
  expect(at([79.4, 35.2])).toEqual(['Ladakh']) // Aksai Chin
  expect(at([77.58, 34.15])).toEqual(['Ladakh']) // Leh
  expect(at([73.47, 34.37])).toEqual(['Jammu and Kashmir']) // Muzaffarabad
  expect(at([74.8, 34.08])).toEqual(['Jammu and Kashmir']) // Srinagar
  expect(at([91.86, 27.59])).toEqual(['Arunachal Pradesh']) // Tawang
  expect(at([77.21, 28.61])).toEqual(['Delhi'])
  expect(at([72.83, 20.4])).toEqual(['Dadra and Nagar Haveli and Daman and Diu']) // Daman
})
