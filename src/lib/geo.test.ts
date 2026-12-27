import { readFileSync } from 'node:fs'
import { geoContains } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology } from 'topojson-specification'
import type { Feature, FeatureCollection } from 'geojson'
import { expect, test } from 'vitest'
import { defaultView } from './geo'
import type { MapDestination } from '../domain/types'

const topo = JSON.parse(readFileSync('public/geo/india.topo.json', 'utf8')) as Topology
const india = feature(topo, Object.values(topo.objects)[0]) as unknown as Feature

// [lon, lat] reference points (M1 acceptance). Kanyakumari sits on the tip: simplifying below ~25% drops it outside.
const delhi: [number, number] = [77.209, 28.6139]
const kanyakumari: [number, number] = [77.5385, 8.0883]
const leh: [number, number] = [77.5771, 34.1526]
const guwahati: [number, number] = [91.7362, 26.1445]

test('reference cities fall inside the silhouette', () => {
  for (const p of [delhi, kanyakumari, leh, guwahati]) expect(geoContains(india, p)).toBe(true)
  expect(geoContains(india, [72.8, 18.9 - 3])).toBe(false) // Arabian Sea
})

const wtopo = JSON.parse(readFileSync('public/geo/world.topo.json', 'utf8')) as Topology
const world = feature(wtopo, Object.values(wtopo.objects)[0]) as unknown as FeatureCollection

test('places abroad fall inside their countries', () => {
  const country = (a3: string) => world.features.find((f) => f.properties?.ADM0_A3 === a3)!
  expect(geoContains(country('FRA'), [2.35, 48.86])).toBe(true) // Paris
  expect(geoContains(country('JPN'), [139.69, 35.69])).toBe(true) // Tokyo
  expect(geoContains(country('LKA'), [79.86, 6.93])).toBe(true) // Colombo
})

test('defaultView: india unless something is abroad', () => {
  const d = (countryCode: string): MapDestination =>
    ({ id: countryCode, name: countryCode, region: null, countryCode, lat: 0, lon: 0, status: 'visited', sacred: false })
  expect(defaultView([])).toBe('india')
  expect(defaultView([d('IN'), d('IN')])).toBe('india')
  expect(defaultView([d('IN'), d('NP')])).toBe('world')
})
