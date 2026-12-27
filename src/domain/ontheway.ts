import { distanceKm } from './progress'

type Point = { lat: number; lon: number }

/** Two places this close are the same site (e.g. a Hot List site and the user's own pin for it). */
export const SAME_PLACE_KM = 0.2

/**
 * Distance in km from p to the segment a–b, and how far along it the nearest point lies (t, 0 at a, 1 at b).
 * Uses an equirectangular projection centred on the segment: within a few hundred km (one leg of a trip)
 * the error is well under 1%. shortcut: legs crossing the antimeridian or near the poles are wrong; upgrade to
 * great-circle cross-track distance if trips ever go there.
 */
export function segmentDistance(p: Point, a: Point, b: Point): { km: number; t: number } {
  const rad = Math.PI / 180
  const kx = 6371 * rad * Math.cos(((a.lat + b.lat) / 2) * rad)
  const ky = 6371 * rad
  const [bx, by] = [(b.lon - a.lon) * kx, (b.lat - a.lat) * ky]
  const [px, py] = [(p.lon - a.lon) * kx, (p.lat - a.lat) * ky]
  const len2 = bx * bx + by * by
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / len2))
  return { km: Math.hypot(px - t * bx, py - t * by), t }
}

export type OnTheWay<C> = C & { km: number; leg: number; t: number } // leg i runs from stop i to stop i + 1

/** Candidates within maxKm of any leg, minus places already stops (same id or the same site), in route order. */
export function onTheWay<C extends Point & { id: string }>(stops: (Point & { id: string })[], candidates: C[], maxKm = 25): OnTheWay<C>[] {
  if (stops.length < 2) return []
  const out: OnTheWay<C>[] = []
  for (const c of candidates) {
    if (stops.some((s) => s.id === c.id || distanceKm(s, c) < SAME_PLACE_KM)) continue
    let best: OnTheWay<C> | null = null
    for (let leg = 0; leg < stops.length - 1; leg++) {
      const { km, t } = segmentDistance(c, stops[leg], stops[leg + 1])
      if (km <= maxKm && (!best || km < best.km)) best = { ...c, km, leg, t }
    }
    if (best) out.push(best)
  }
  return out.sort((x, y) => x.leg - y.leg || x.t - y.t)
}

/** Total straight-line km between consecutive stops. */
export const routeKm = (stops: Point[]) => stops.slice(1).reduce((sum, s, i) => sum + distanceKm(stops[i], s), 0)
