import { expect, test } from 'vitest'
import { initialsOf, posterLayout, stampDesign } from './sealStamp'

test('deterministic: the same site always gets the same seal', () => {
  const a = stampDesign({ id: 'p-123', name: 'Kedarnath' }, '12 Jyotirlingas', '14 May 2023')
  const b = stampDesign({ id: 'p-123', name: 'Kedarnath' }, '12 Jyotirlingas', '14 May 2023')
  expect(a).toEqual(b)
})

test('variety: many sites spread over every shape and several rays/dot patterns', () => {
  const designs = Array.from({ length: 60 }, (_, i) => stampDesign({ id: `place-${i}`, name: 'X' }, 'L', null))
  expect(new Set(designs.map((d) => d.shape)).size).toBe(4)
  expect(new Set(designs.map((d) => d.rays.split('M').length)).size).toBeGreaterThan(2)
  expect(new Set(designs.map((d) => d.dots.length)).size).toBeGreaterThan(2)
  expect(new Set(designs.map((d) => JSON.stringify([d.outline, d.rays, d.dots]))).size).toBeGreaterThan(50)
})

test('rim text: list name upper-cased and clipped, date optional', () => {
  const d = stampDesign({ id: 'a', name: 'Hampi' }, 'UNESCO World Heritage Sites in India', null)
  expect(d.rimTop).toBe('UNESCO WORLD HERITAGE SIT…')
  expect(d.rimBottom).toBe('')
  expect(stampDesign({ id: 'a', name: 'Hampi' }, 'L', '2019').rimBottom).toBe('2019')
})

test('initials skip honorifics and filler', () => {
  expect(initialsOf('Sri Kalahasti Temple')).toBe('K')
  expect(initialsOf('Temple of the Tooth')).toBe('T')
  expect(initialsOf('Bodh Gaya')).toBe('BG')
  expect(initialsOf('Shri')).toBe('S')
})

test('poster layout widens the grid to stay within the height cap', () => {
  expect(posterLayout(5)).toMatchObject({ cols: 4, rows: 2 })
  const big = posterLayout(400)
  expect(big.cols).toBeGreaterThan(4)
  expect(big.height).toBeLessThanOrEqual(4800)
})
