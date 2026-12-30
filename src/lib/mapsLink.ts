/**
 * Reads a location typed or pasted into place search: plain coordinates, Google's degrees-minutes-seconds form,
 * a Plus Code, or a Google Maps link. Pure: short links (maps.app.goo.gl) are only recognised here, and /api/maps-link
 * expands them; a short Plus Code needs its town looked up by the caller.
 */
import { decodeFull, isFullCode, isShortCode } from './plusCode.ts' // .ts: api/maps-link.ts compiles this file with Node-style imports

export interface PastedPoint {
  lat: number
  lon: number
  name: string | null // from a /maps/place/<name>/ link; null for bare coordinates
}

export type LocationInput =
  | { kind: 'point'; point: PastedPoint }
  | { kind: 'short-link'; url: string } // needs expanding by /api/maps-link first
  | { kind: 'no-location' } // a Google Maps link, but without coordinates in it
  | { kind: 'plus-short'; code: string; locality: string | null } // "P3P8+3Q Kedarnath": recover from the town's location
  | null // not a location: search as text

const SHORT_HOSTS = new Set(['maps.app.goo.gl', 'goo.gl'])
/** google.com, www.google.co.in, maps.google.com and the like. */
export const isGoogleHost = (h: string) => /^(?:www\.|maps\.)?google\.(?:com|[a-z]{2}|com?\.[a-z]{2})$/.test(h)
// share.google/<id> redirects via www.google.com/share.google?q=<id> to a Google search, so both hops count as short.
export const isShortLink = (u: URL) =>
  u.protocol === 'https:' &&
  (u.hostname === 'maps.app.goo.gl' || u.hostname === 'share.google' || (u.hostname === 'goo.gl' && u.pathname.startsWith('/maps')) || (isGoogleHost(u.hostname) && u.pathname === '/share.google'))

const valid = (lat: number, lon: number) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0)
const point = (lat: number, lon: number, name: string | null = null): LocationInput => (valid(lat, lon) ? { kind: 'point', point: { lat, lon, name } } : null)

const NUM = String.raw`[+-]?\d{1,3}(?:\.\d+)?`
// "30.7352, 79.0669", "30.7352 79.0669", "30.7352° N, 79.0669° E". Bare integers need a comma ("30, 79" is clear; "30 79" might be a search).
const DECIMAL = new RegExp(String.raw`^(${NUM})\s*°?\s*([NS])?\s*(,|;|\s)\s*(${NUM})\s*°?\s*([EW])?$`, 'i')
// One DMS half: 30°44'06.7"N (seconds optional; straight or typographic marks).
const DMS = String.raw`(\d{1,3})\s*°\s*(\d{1,2})\s*['′’]\s*(?:(\d{1,2}(?:\.\d+)?)\s*(?:"|″|”|'')\s*)?([NSEW])`

function parseCoordinates(s: string): LocationInput {
  const d = DECIMAL.exec(s)
  if (d) {
    const [, a, ns, sep, b, ew] = d
    if (sep.trim() === '' && !a.includes('.') && !b.includes('.') && !ns && !ew) return null
    if ((ns && a.startsWith('-')) || (ew && b.startsWith('-'))) return null // "-30 S" is ambiguous
    return point(Number(a) * (ns?.toUpperCase() === 'S' ? -1 : 1), Number(b) * (ew?.toUpperCase() === 'W' ? -1 : 1))
  }
  const m = new RegExp(String.raw`^${DMS}[\s,]+${DMS}$`, 'i').exec(s)
  if (m) {
    const half = (deg: string, min: string, sec: string | undefined, hemi: string) => (Number(deg) + Number(min) / 60 + Number(sec ?? 0) / 3600) * (/[SW]/i.test(hemi) ? -1 : 1)
    const [first, second] = [half(m[1], m[2], m[3], m[4]), half(m[5], m[6], m[7], m[8])]
    const firstIsLat = /[NS]/i.test(m[4])
    if (firstIsLat === /[NS]/i.test(m[8])) return null // two latitudes or two longitudes
    return firstIsLat ? point(first, second) : point(second, first)
  }
  return null
}

// "8J2XP3P8+3Q", or as Google Maps shows it: "P3P8+3Q Kedarnath, Uttarakhand" (a short code plus its town).
const PLUS = /^([23456789CFGHJMPQRVWX0]{2,8}\+[23456789CFGHJMPQRVWX]*)(?:[\s,]+(.+))?$/i

function parsePlusCode(s: string): LocationInput {
  const m = PLUS.exec(s)
  if (!m) return null
  const [, code, rest] = m
  if (isFullCode(code)) {
    const { lat, lon } = decodeFull(code)
    return point(lat, lon)
  }
  if (isShortCode(code)) return { kind: 'plus-short', code: code.toUpperCase(), locality: rest?.trim() || null }
  return null
}

/** Coordinates inside a full Google Maps URL, most precise first: the place's own pin, a query, then the view's centre. */
function parseGoogleUrl(u: URL): LocationInput {
  const href = decodeURIComponent(u.href)
  const nameSeg = /\/maps\/place\/([^/@]+)/.exec(u.pathname)?.[1]
  let name = nameSeg ? decodeURIComponent(nameSeg.replace(/\+/g, ' ')).trim() : null
  if (name && parseCoordinates(name)) name = null // /maps/place/30.73,79.06 carries no name

  const pin = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(href)
  if (pin) return point(Number(pin[1]), Number(pin[2]), name)
  for (const key of ['q', 'query', 'll', 'center', 'destination', 'daddr']) {
    const v = u.searchParams.get(key)?.replace(/^loc:/, '').trim()
    const p = v ? parseCoordinates(v.replace(/\+/g, ' ')) ?? parsePlusCode(v) : null
    if (p?.kind === 'point') return point(p.point.lat, p.point.lon, name)
    if (p?.kind === 'plus-short') return p
  }
  const inPath = /\/maps\/(?:search|place|dir\/[^/]*)\/([^/@]+)/.exec(u.pathname)?.[1]
  const p = inPath ? parseCoordinates(decodeURIComponent(inPath).replace(/\+/g, ' ')) : null
  if (p?.kind === 'point') return point(p.point.lat, p.point.lon, name)
  const at = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(href)
  if (at) return point(Number(at[1]), Number(at[2]), name)
  return { kind: 'no-location' }
}

export function parseLocationInput(text: string): LocationInput {
  const s = text.trim()
  if (!s || s.length > 2000) return null
  const coords = parseCoordinates(s) ?? parsePlusCode(s)
  if (coords) return coords
  const looksLikeUrl = /^(?:https?:\/\/)?(?:[\w-]+\.)*(?:google\.[a-z.]+|goo\.gl|share\.google)\//i.test(s)
  if (!looksLikeUrl) return null
  let u: URL
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`)
  } catch {
    return null
  }
  if (u.protocol === 'http:') u.protocol = 'https:'
  if (isShortLink(u)) return { kind: 'short-link', url: u.href }
  if (SHORT_HOSTS.has(u.hostname)) return null // goo.gl but not a maps link
  if (!isGoogleHost(u.hostname) || !(u.pathname.startsWith('/maps') || u.hostname.startsWith('maps.'))) return null
  return parseGoogleUrl(u)
}

/** The place name in a Google search URL, which is where an expanded share.google link lands (no coordinates in it). */
export function searchQueryOf(href: string): string | null {
  try {
    const u = new URL(href)
    return (u.pathname === '/search' && isGoogleHost(u.hostname) && u.searchParams.get('q')?.trim().slice(0, 200)) || null
  } catch {
    return null
  }
}
