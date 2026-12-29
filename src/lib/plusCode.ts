/**
 * Plus Codes (Open Location Code, the open spec Google Maps uses): decoding full codes and recovering short ones.
 * Spec: https://github.com/google/open-location-code/blob/main/Documentation/Specification/specification.md
 */

const ALPHABET = '23456789CFGHJMPQRVWX'
const SEP = '+'
const PAD = '0'
const PAIR_RES = [20, 1, 0.05, 0.0025, 0.000125] // degrees per digit for each lat/lng pair
const GRID_ROWS = 5
const GRID_COLS = 4

const digit = (c: string) => ALPHABET.indexOf(c.toUpperCase())

/** Structurally valid code: one '+' at an even position ≤ 8, padding only before '+' and only in full codes. */
export function isValidCode(code: string): boolean {
  const c = code.toUpperCase()
  const sep = c.indexOf(SEP)
  if (sep < 0 || sep !== c.lastIndexOf(SEP) || sep > 8 || sep % 2 === 1) return false
  if (c.length - sep - 1 === 1) return false // a single digit after '+' is never valid
  const pad = c.indexOf(PAD)
  if (pad >= 0) {
    if (sep < 8 || pad === 0 || pad % 2 === 1) return false
    if (!/^0+$/.test(c.slice(pad, sep)) || c.length > sep + 1) return false
  }
  return [...c].every((ch, i) => i === sep || (pad >= 0 && i >= pad && i < sep) || digit(ch) >= 0)
}

export const isShortCode = (code: string) => isValidCode(code) && code.indexOf(SEP) < 8

/** Full code: 8 digits before '+', and the first lat/lng digits within range (lat < 180°, lng < 360°). */
export function isFullCode(code: string): boolean {
  if (!isValidCode(code) || code.indexOf(SEP) !== 8) return false
  return digit(code[0]) * PAIR_RES[0] < 180 && digit(code[1]) * PAIR_RES[0] < 360
}

/** Centre of a full code's area. */
export function decodeFull(code: string): { lat: number; lon: number } {
  if (!isFullCode(code)) throw new Error(`Not a full Plus Code: ${code}`)
  const d = code.toUpperCase().replace(SEP, '').replace(/0+$/, '')
  let lat = -90
  let lon = -180
  let latRes = PAIR_RES[0]
  let lonRes = PAIR_RES[0]
  for (let i = 0; i < Math.min(d.length, 10); i += 2) {
    latRes = lonRes = PAIR_RES[i / 2]
    lat += digit(d[i]) * latRes
    if (i + 1 < d.length) lon += digit(d[i + 1]) * lonRes
  }
  for (let i = 10; i < Math.min(d.length, 15); i++) {
    latRes /= GRID_ROWS
    lonRes /= GRID_COLS
    const v = digit(d[i])
    lat += Math.floor(v / GRID_COLS) * latRes
    lon += (v % GRID_COLS) * lonRes
  }
  return { lat: Math.min(lat + latRes / 2, 90), lon: lon + lonRes / 2 }
}

/** The 10-digit code of a point: enough to supply a short code's missing leading digits. */
function encodePrefix(lat: number, lon: number): string {
  // Whole units of the finest pair (1/8000°) avoid floating-point drift between digits.
  const latU = Math.floor((Math.min(Math.max(lat, -90), 90 - 1e-9) + 90) * 8000)
  const lonU = Math.floor((((lon + 180) % 360) + 360) % 360 * 8000)
  let out = ''
  for (const res of PAIR_RES) {
    const unit = Math.round(res * 8000)
    out += ALPHABET[Math.floor(latU / unit) % 20] + ALPHABET[Math.floor(lonU / unit) % 20]
  }
  return out.slice(0, 8) + SEP + out.slice(8)
}

/** Recovers the full code nearest a reference point (the spec's recoverNearest), then decodes it. */
export function recoverShort(short: string, refLat: number, refLon: number): { lat: number; lon: number } {
  if (!isShortCode(short)) throw new Error(`Not a short Plus Code: ${short}`)
  refLat = Math.min(Math.max(refLat, -90), 90)
  refLon = ((((refLon + 180) % 360) + 360) % 360) - 180
  const missing = 8 - short.indexOf(SEP)
  const res = 20 ** (2 - missing / 2) // size of the area the missing digits would pick
  const full = encodePrefix(refLat, refLon).slice(0, missing) + short.toUpperCase()
  let { lat, lon } = decodeFull(full)
  // The prefix came from the reference's cell; step one cell if that puts the place over half a cell away.
  if (refLat + res / 2 < lat && lat - res >= -90) lat -= res
  else if (refLat - res / 2 > lat && lat + res <= 90) lat += res
  const dLon = ((((lon - refLon + 180) % 360) + 360) % 360) - 180 // east-west distance, across ±180° if shorter
  if (dLon > res / 2) lon -= res
  else if (dLon < -res / 2) lon += res
  return { lat, lon: ((((lon + 180) % 360) + 360) % 360) - 180 }
}
