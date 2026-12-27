import { expect, test } from 'vitest'
import { distanceKm, nearest } from './nearest'

const delhi = { lat: 28.6139, lon: 77.209 }
const mumbai = { lat: 19.076, lon: 72.8777 }

test('distanceKm: known city pair and zero', () => {
  expect(distanceKm(delhi, mumbai)).toBeGreaterThan(1140)
  expect(distanceKm(delhi, mumbai)).toBeLessThan(1160)
  expect(distanceKm(delhi, delhi)).toBe(0)
})

test('distanceKm crosses the antimeridian the short way', () => {
  expect(distanceKm({ lat: 0, lon: 179.99 }, { lat: 0, lon: -179.99 })).toBeLessThan(3)
})

test('nearest picks the closest place within 2 km', () => {
  const a = { id: 'a', lat: 28.62, lon: 77.209 } // ~0.7 km
  const b = { id: 'b', lat: 28.615, lon: 77.209 } // ~0.1 km
  const far = { id: 'far', ...mumbai }
  expect(nearest(delhi, [a, far, b])?.id).toBe('b')
})

test('nearest returns null when nothing is within range', () => {
  expect(nearest(delhi, [{ id: 'x', lat: 28.64, lon: 77.209 }])).toBeNull() // ~2.9 km
  expect(nearest(delhi, [])).toBeNull()
})
