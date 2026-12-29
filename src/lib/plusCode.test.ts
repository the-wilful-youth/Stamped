// Expected values come from Google's reference implementation (open-location-code), not from this code.
import { describe, expect, it } from 'vitest'
import { decodeFull, isFullCode, isShortCode, isValidCode, recoverShort } from './plusCode'

const near = (got: { lat: number; lon: number }, lat: number, lon: number) => {
  expect(got.lat).toBeCloseTo(lat, 7)
  expect(got.lon).toBeCloseTo(lon, 7)
}

describe('decodeFull', () => {
  it('decodes full codes to the centre of their area, including grid digits and padding', () => {
    near(decodeFull('849VCWC8+R9'), 37.4220625, -122.0840625)
    near(decodeFull('8FW4V75V+8Q'), 48.8583125, 2.2944375)
    near(decodeFull('8fw4v75v+8q'), 48.8583125, 2.2944375) // case-insensitive
    near(decodeFull('7JWVQ75G+C3'), 28.7585625, 77.2751875)
    near(decodeFull('7JWVQ75G+C3X'), 28.7586125, 77.275234375) // 11th digit: the 5×4 grid
    near(decodeFull('8FVC0000+'), 47.5, 8.5)
  })
})

describe('validity', () => {
  it('tells full, short and invalid codes apart', () => {
    expect([isValidCode('849VCWC8+R9'), isFullCode('849VCWC8+R9'), isShortCode('849VCWC8+R9')]).toEqual([true, true, false])
    expect([isValidCode('CWC8+R9'), isFullCode('CWC8+R9'), isShortCode('CWC8+R9')]).toEqual([true, false, true])
    for (const bad of ['849VCWC8R9', '849VCWC8+R', '849V+CWC8+R9', '8FVC00+', 'CWC8+R9A1', 'ABCD+EF', 'X49VCWC8+R9', '8FVC0000+22'])
      expect(isValidCode(bad) && (isFullCode(bad) || isShortCode(bad)), bad).toBe(false)
  })
})

describe('recoverShort', () => {
  it('recovers a short code from a nearby town, as Google Maps shows them', () => {
    near(recoverShort('V75V+8Q', 48.86, 2.35), 48.8583125, 2.2944375) // Paris
    near(recoverShort('P3P8+3Q', 30.73, 79.06), decodeFull('8J2XP3P8+3Q').lat, decodeFull('8J2XP3P8+3Q').lon) // Kedarnath
  })

  it("picks the nearest match when the town sits in the next cell", () => {
    near(recoverShort('V75V+8Q', 49.2, 2.3), 48.8583125, 2.2944375) // reference across the 49°N line
  })

  it('works across the antimeridian', () => {
    near(recoverShort('2X2X+2X', 10.1, -179.9), 10.0000625, 179.9999375)
  })
})
