import { describe, expect, it } from 'vitest'
import { isShortLink, parseLocationInput, searchQueryOf } from './mapsLink'

const pt = (lat: number, lon: number, name: string | null = null) => ({ kind: 'point', point: { lat, lon, name } })
const near = (text: string, lat: number, lon: number) => {
  const r = parseLocationInput(text)
  expect(r?.kind, text).toBe('point')
  if (r?.kind !== 'point') return
  expect(r.point.lat).toBeCloseTo(lat, 4)
  expect(r.point.lon).toBeCloseTo(lon, 4)
}

describe('coordinates', () => {
  it('reads decimal pairs as Google Maps copies them, and common variants', () => {
    expect(parseLocationInput('30.735217, 79.066895')).toEqual(pt(30.735217, 79.066895))
    expect(parseLocationInput('  30.7352 79.0669 ')).toEqual(pt(30.7352, 79.0669))
    expect(parseLocationInput('30.7352;79.0669')).toEqual(pt(30.7352, 79.0669))
    expect(parseLocationInput('30, 79')).toEqual(pt(30, 79))
    expect(parseLocationInput('-33.8568, 151.2153')).toEqual(pt(-33.8568, 151.2153))
    near('30.7352° N, 79.0669° E', 30.7352, 79.0669)
    near('33.86 S, 151.21 E', -33.86, 151.21)
  })

  it("reads Google's degrees-minutes-seconds, either order", () => {
    near(`30°44'06.7"N 79°04'00.8"E`, 30.735194, 79.066889)
    near(`79°04'00.8"E 30°44'06.7"N`, 30.735194, 79.066889)
    near(`30° 44′ 6.7″ N, 79° 4′ 0.8″ E`, 30.735194, 79.066889)
    near(`33°51'N 151°12'E`, 33.85, 151.2)
  })

  it('leaves text, out-of-range and ambiguous input to normal search', () => {
    for (const s of ['Kedarnath', 'Sector 17 Chandigarh', '30 79', '95.1, 79.0', '30.1, 190.5', '0, 0', '-30 S, 79 E', `30°44'N 31°04'S`, '', '1.2.3, 4'])
      expect(parseLocationInput(s), s).toBeNull()
  })
})

describe('Google Maps links', () => {
  it("prefers the place's own pin over the map view's centre, and takes the name", () => {
    expect(
      parseLocationInput('https://www.google.com/maps/place/Kedarnath+Temple/@30.7346,79.0640,17z/data=!3m1!4b1!4m6!3m5!1s0x39a7d!8m2!3d30.7352184!4d79.0668893!16s%2Fm%2F02r_4y'),
    ).toEqual(pt(30.7352184, 79.0668893, 'Kedarnath Temple'))
    expect(parseLocationInput('https://www.google.co.in/maps/place/Devalsari%2C+Uttarakhand/@30.52,78.25,15z')).toEqual(pt(30.52, 78.25, 'Devalsari, Uttarakhand'))
  })

  it('reads query, search, view and legacy link forms', () => {
    expect(parseLocationInput('https://www.google.com/maps?q=30.7352,79.0669')).toEqual(pt(30.7352, 79.0669))
    expect(parseLocationInput('https://maps.google.com/?q=loc:30.7352+79.0669')).toEqual(pt(30.7352, 79.0669))
    expect(parseLocationInput('https://www.google.com/maps/search/?api=1&query=30.7352%2C79.0669')).toEqual(pt(30.7352, 79.0669))
    expect(parseLocationInput('https://www.google.com/maps/search/30.7352,+79.0669?entry=tts')).toEqual(pt(30.7352, 79.0669))
    expect(parseLocationInput('https://www.google.com/maps/@30.7352,79.0669,15z')).toEqual(pt(30.7352, 79.0669))
    expect(parseLocationInput('google.com/maps/place/30.7352,79.0669')).toEqual(pt(30.7352, 79.0669))
    expect(parseLocationInput('http://maps.google.com/maps?ll=30.7352,79.0669&z=14')).toEqual(pt(30.7352, 79.0669))
  })

  it('recognises short links for the server to expand, and links with no location', () => {
    expect(parseLocationInput('https://maps.app.goo.gl/AbCdEf123')).toEqual({ kind: 'short-link', url: 'https://maps.app.goo.gl/AbCdEf123' })
    expect(parseLocationInput('maps.app.goo.gl/AbCdEf123')).toEqual({ kind: 'short-link', url: 'https://maps.app.goo.gl/AbCdEf123' })
    expect(parseLocationInput('https://goo.gl/maps/xyz')).toEqual({ kind: 'short-link', url: 'https://goo.gl/maps/xyz' })
    expect(parseLocationInput('https://www.google.com/maps/search/kedarnath+temple')).toEqual({ kind: 'no-location' })
  })

  it('ignores links that are not Google Maps', () => {
    for (const s of ['https://evil.example/maps/@30.7,79.0,15z', 'https://www.google.com/search?q=30.7,79.0', 'https://goo.gl/xyz', 'https://google.com.evil.example/maps/@30.7,79.0', 'https://www.openstreetmap.org/#map=15/30.73/79.06'])
      expect(parseLocationInput(s), s).toBeNull()
  })
})

describe('Plus Codes', () => {
  it('decodes full codes on the spot (no lookup), with or without a trailing place name', () => {
    near('8J2XP3P8+3Q', 30.7351875, 79.0669375)
    near('8j2xp3p8+3q', 30.7351875, 79.0669375)
    near('8J2XP3P8+3Q Kedarnath', 30.7351875, 79.0669375)
    near('https://www.google.com/maps?q=8J2XP3P8%2B3Q', 30.7351875, 79.0669375)
  })

  it('hands short codes back with their town, as Google Maps shows them', () => {
    expect(parseLocationInput('P3P8+3Q Kedarnath, Uttarakhand')).toEqual({ kind: 'plus-short', code: 'P3P8+3Q', locality: 'Kedarnath, Uttarakhand' })
    expect(parseLocationInput('p3p8+3q, Kedarnath')).toEqual({ kind: 'plus-short', code: 'P3P8+3Q', locality: 'Kedarnath' })
    expect(parseLocationInput('P3P8+3Q')).toEqual({ kind: 'plus-short', code: 'P3P8+3Q', locality: null })
  })

  it('leaves look-alikes to normal search', () => {
    for (const s of ['A1B2+C3', 'P3P+8Q', 'C++ tutorial', '8FVC00+ Zurich']) expect(parseLocationInput(s), s).toBeNull()
  })
})

describe('share.google links', () => {
  it('treats share.google and its google.com hop as short links', () => {
    expect(parseLocationInput('https://share.google/V66UZk1fYMdB5Z5n3')).toEqual({ kind: 'short-link', url: 'https://share.google/V66UZk1fYMdB5Z5n3' })
    expect(parseLocationInput('share.google/V66UZk1fYMdB5Z5n3')).toEqual({ kind: 'short-link', url: 'https://share.google/V66UZk1fYMdB5Z5n3' })
    expect(isShortLink(new URL('https://www.google.com/share.google?q=V66UZk1fYMdB5Z5n3'))).toBe(true)
  })
  it('reads the place name from the Google search it expands to', () => {
    expect(searchQueryOf('https://www.google.com/search?kgmid=/g/11tmkfz3wr&q=Devalsari+Temple&source=sh/x/loc')).toBe('Devalsari Temple')
    expect(searchQueryOf('https://www.google.com/maps/@30.7,79.0,15z')).toBeNull()
    expect(searchQueryOf('https://evil.example/search?q=x')).toBeNull()
  })
})

it('reads the place pin, not the view centre, from a real expanded maps.app.goo.gl link', () => {
  const href = 'https://www.google.com/maps/place/Devalsari+Temple/@30.5453207,78.187656,462m/data=!3m1!1e3!4m7!3m6!1s0x3908c5c51371c333:0x64a1f29bcfe66078!8m2!3d30.544701!4d78.1921967!15sCglkZXZhbHNhcmlaCyIJZGV2YWxzYXJpkgEMaGluZHVfdGVtcGxlmgFEQ2k5RFFVbFJRVU52WkVOb2RIbGpSamx2VDJ4S1UyTnRkRFpOVmpsaFZrUkJlbUZ0Y0RaaE1uaDBZVVZrYjJWclJSQULgAQD6AQQIABBM!16s%2Fg%2F11tmkfz3wr!18m1!1e1?entry=tts&g_ep=EgoyMDI2MTIxNi4wIOC7DCoASAFQAw%3D%3D'
  expect(parseLocationInput(href)).toEqual(pt(30.544701, 78.1921967, 'Devalsari Temple'))
})
