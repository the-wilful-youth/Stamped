import { expect, test } from 'vitest'
import { readExif, toMeta } from './exif'

test('maps date, GPS and size', () => {
  const m = toMeta({ DateTimeOriginal: new Date('2024-03-01T10:00:00Z'), latitude: 30.73, longitude: 79.07, ExifImageWidth: 4032, ExifImageHeight: 3024 })
  expect(m).toEqual({ takenAt: '2024-03-01T10:00:00.000Z', lat: 30.73, lon: 79.07, width: 4032, height: 3024 })
})

test('drops missing or bogus values', () => {
  expect(toMeta({ latitude: 0, longitude: 0, DateTimeOriginal: new Date('nope') })).toEqual({ takenAt: null, lat: null, lon: null, width: null, height: null })
  expect(toMeta({ latitude: 12 })).toMatchObject({ lat: null, lon: null })
  expect(toMeta(undefined).takenAt).toBeNull()
})

test('a JPEG without EXIF reads as all nulls', async () => {
  // Minimal JFIF header + end marker: valid start, no APP1/EXIF segment.
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9])
  expect(await readExif(jpeg.buffer)).toEqual({ takenAt: null, lat: null, lon: null, width: null, height: null })
})

test('garbage input does not throw', async () => {
  expect((await readExif(new Uint8Array([1, 2, 3]).buffer)).lat).toBeNull()
})
