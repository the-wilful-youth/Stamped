import { expect, test } from 'vitest'
import { isHeic, previewPlan } from './heic'

test('isHeic by mime type, by extension (any case), and with an empty type', () => {
  expect(isHeic({ name: 'photo', type: 'image/heic' })).toBe(true)
  expect(isHeic({ name: 'photo', type: 'image/heif-sequence' })).toBe(true)
  expect(isHeic({ name: 'IMG_0001.HEIC', type: '' })).toBe(true)
  expect(isHeic({ name: 'IMG_0001.heif', type: '' })).toBe(true)
  expect(isHeic({ name: 'IMG_0001.jpg', type: 'image/jpeg' })).toBe(false)
  expect(isHeic({ name: 'heic.png', type: '' })).toBe(false)
  expect(isHeic({ name: 'notes.heic.txt', type: 'text/plain' })).toBe(false)
})

test('previewPlan converts only HEIC the browser could not decode', () => {
  expect(previewPlan({ name: 'IMG.HEIC', type: '' }, true)).toBe('native') // Safari
  expect(previewPlan({ name: 'IMG.HEIC', type: '' }, false)).toBe('convert') // Chrome, Firefox
  expect(previewPlan({ name: 'scan.tiff', type: 'image/tiff' }, false)).toBe('none')
})
