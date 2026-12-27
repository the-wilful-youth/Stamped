import { readFileSync } from 'node:fs'
import { geoContains } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology } from 'topojson-specification'
import type { Feature } from 'geojson'
import { expect, test } from 'vitest'
import { sampleDestinations } from './fixture'

const topo = JSON.parse(readFileSync('public/geo/india.topo.json', 'utf8')) as Topology
const india = feature(topo, Object.values(topo.objects)[0]) as unknown as Feature

test('deterministic, honours count, unique ids', () => {
  expect(sampleDestinations()).toEqual(sampleDestinations())
  expect(sampleDestinations()).toHaveLength(60)
  expect(sampleDestinations(5)).toHaveLength(5)
  expect(sampleDestinations(2000)).toHaveLength(2000)
  const ids = sampleDestinations(2000).map((d) => d.id)
  expect(new Set(ids).size).toBe(ids.length)
})

test('has places abroad and sacred places', () => {
  const s = sampleDestinations()
  expect(s.some((d) => d.countryCode !== 'IN')).toBe(true)
  expect(s.filter((d) => d.sacred).map((d) => d.name).sort()).toEqual(['Kedarnath', 'Somnath'])
})

test('every Indian entry (named and filler) lies inside the India silhouette', () => {
  const outside = sampleDestinations(500).filter((d) => d.countryCode === 'IN' && !geoContains(india, [d.lon, d.lat]))
  expect(outside.map((d) => d.name)).toEqual([])
})
