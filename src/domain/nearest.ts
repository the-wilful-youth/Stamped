export interface LatLon {
  lat: number
  lon: number
}

const EARTH_KM = 6371.0088 // mean radius

/** Great-circle distance in km (haversine). */
export function distanceKm(a: LatLon, b: LatLon): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** The closest item within maxKm of p, or null. */
export function nearest<T extends LatLon>(p: LatLon, items: readonly T[], maxKm = 2): T | null {
  let best: T | null = null
  let bestKm = maxKm
  for (const it of items) {
    const km = distanceKm(p, it)
    if (km <= bestKm) [best, bestKm] = [it, km]
  }
  return best
}
