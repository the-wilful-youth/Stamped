// SAMPLE DATA ONLY, until M2 replaces it with Supabase. Coordinates are approximate city centres, [lon, lat].
import type { DestinationStatus, MapDestination } from '../../domain/types'

type Named = [name: string, region: string | null, countryCode: string, lon: number, lat: number, status: DestinationStatus, sacred?: boolean]

const NAMED: Named[] = [
  ['Delhi', 'Delhi', 'IN', 77.21, 28.61, 'visited'],
  ['Mumbai', 'Maharashtra', 'IN', 72.88, 19.08, 'visited'],
  ['Kolkata', 'West Bengal', 'IN', 88.36, 22.57, 'visited'],
  ['Chennai', 'Tamil Nadu', 'IN', 80.25, 13.08, 'visited'],
  ['Bengaluru', 'Karnataka', 'IN', 77.59, 12.97, 'visited'],
  ['Leh', 'Ladakh', 'IN', 77.58, 34.15, 'planned'],
  ['Guwahati', 'Assam', 'IN', 91.74, 26.14, 'visited'],
  ['Kanyakumari', 'Tamil Nadu', 'IN', 77.54, 8.09, 'wishlist'],
  ['Varanasi', 'Uttar Pradesh', 'IN', 82.97, 25.32, 'visited'],
  ['Rishikesh', 'Uttarakhand', 'IN', 78.27, 30.09, 'visited'],
  ['Jaipur', 'Rajasthan', 'IN', 75.79, 26.91, 'visited'],
  ['Udaipur', 'Rajasthan', 'IN', 73.71, 24.58, 'planned'],
  ['Shillong', 'Meghalaya', 'IN', 91.89, 25.58, 'wishlist'],
  ['Port Blair', 'Andaman and Nicobar Islands', 'IN', 92.73, 11.62, 'wishlist'],
  ['Kochi', 'Kerala', 'IN', 76.29, 9.98, 'visited'],
  ['Kedarnath', 'Uttarakhand', 'IN', 79.07, 30.73, 'visited', true],
  ['Somnath', 'Gujarat', 'IN', 70.41, 20.91, 'planned', true], // temple is ~70.40, 20.89 on the shore; nudged ~2 km inland to stay inside the 25%-simplified silhouette
  ['Amritsar', 'Punjab', 'IN', 74.87, 31.63, 'visited'],
  ['Hyderabad', 'Telangana', 'IN', 78.47, 17.39, 'visited'],
  ['Bhopal', 'Madhya Pradesh', 'IN', 77.41, 23.26, 'visited'],
  ['Kathmandu', null, 'NP', 85.32, 27.72, 'visited'],
  ['Colombo', null, 'LK', 79.86, 6.93, 'wishlist'],
  ['Paris', null, 'FR', 2.35, 48.86, 'visited'],
  ['Tokyo', null, 'JP', 139.69, 35.69, 'wishlist'],
  ['New York', null, 'US', -74.01, 40.71, 'planned'],
]

// Inland anchors only, so ±0.5° filler doesn't land in the sea.
const ANCHORS = ['Delhi', 'Bengaluru', 'Varanasi', 'Jaipur', 'Udaipur', 'Hyderabad', 'Bhopal', 'Guwahati'].map(
  (n) => NAMED.find((p) => p[0] === n)!,
)

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Deterministic sample destinations: named real places first, then jittered filler up to `count`. */
export function sampleDestinations(count = 60): MapDestination[] {
  const out: MapDestination[] = NAMED.slice(0, count).map(([name, region, countryCode, lon, lat, status, sacred = false], i) => ({
    id: `sample-${i + 1}`, name, region, countryCode, lon, lat, status, sacred,
  }))
  const rand = mulberry32(42)
  for (let i = out.length; i < count; i++) {
    const [, , , lon, lat] = ANCHORS[Math.floor(rand() * ANCHORS.length)]
    const r = rand()
    out.push({
      id: `sample-${i + 1}`,
      name: `Sample ${i + 1}`,
      region: null,
      countryCode: 'IN',
      lon: round2(lon + (rand() - 0.5)),
      lat: round2(lat + (rand() - 0.5)),
      status: r < 0.7 ? 'visited' : r < 0.85 ? 'planned' : 'wishlist',
      sacred: false,
    })
  }
  return out
}
