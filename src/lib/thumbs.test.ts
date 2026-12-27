import { expect, test } from 'vitest'
import { fitWithin } from './thumbs'

test('fitWithin scales the long side and keeps aspect', () => {
  expect(fitWithin(4000, 3000, 400)).toEqual({ width: 400, height: 300 })
  expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 })
})

test('fitWithin never upscales and never returns 0', () => {
  expect(fitWithin(300, 200, 400)).toEqual({ width: 300, height: 200 })
  expect(fitWithin(10000, 1, 400)).toEqual({ width: 400, height: 1 })
})
