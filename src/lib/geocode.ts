// Place search via Photon (OpenStreetMap). Results are only suggestions until the user saves one.
import { z } from 'zod'

export interface PlaceSuggestion {
  name: string
  region: string | null // state / province
  context: string // "Dehradun, Uttarakhand, India" for display
  countryCode: string
  lat: number
  lon: number
  osmRef: string | null // N123 / W45 / R6; null for a pin dropped on the map
}

const Feature = z.object({
  geometry: z.object({ coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]) }),
  properties: z.object({
    name: z.string().min(1).max(200),
    osm_type: z.enum(['N', 'W', 'R']),
    osm_id: z.number().int().nonnegative(),
    countrycode: z.string().regex(/^[A-Za-z]{2}$/),
    state: z.string().max(200).optional(), // destinations.region CHECK is <= 200
    city: z.string().optional(),
    county: z.string().optional(),
    country: z.string().optional(),
  }),
})

/** Turns Photon's GeoJSON into suggestions, dropping anything malformed or unnamed. */
export function parsePhoton(json: unknown): PlaceSuggestion[] {
  const features = z.object({ features: z.array(z.unknown()) }).parse(json).features
  return features.flatMap((f) => {
    const r = Feature.safeParse(f)
    if (!r.success) return []
    const p = r.data.properties
    const [lon, lat] = r.data.geometry.coordinates
    const context = [p.city ?? p.county, p.state, p.country].filter((x, i, a) => x && x !== p.name && a.indexOf(x) === i).join(', ')
    return [{ name: p.name, region: p.state ?? null, context, countryCode: p.countrycode.toUpperCase(), lat, lon, osmRef: `${p.osm_type}${p.osm_id}` }]
  })
}

// Reverse lookup is lenient: the nearest OSM object may be a road or village with no name of its own.
const ReverseFeature = z.object({
  properties: z.object({
    name: z.string().max(200).optional(),
    street: z.string().max(200).optional(),
    city: z.string().max(200).optional(),
    county: z.string().max(200).optional(),
    state: z.string().max(200).optional(),
    country: z.string().optional(),
    countrycode: z.string().regex(/^[A-Za-z]{2}$/),
  }),
})

/**
 * A pin dropped at lat/lon: Photon's nearest feature only supplies a suggested name, region and country.
 * The pin keeps the exact clicked point and no OSM id, so it never merges with a searched place.
 * Returns null when Photon knows nothing there (e.g. open sea): without a country the place can't be saved.
 */
export function parseReverse(json: unknown, lat: number, lon: number): PlaceSuggestion | null {
  const features = z.object({ features: z.array(z.unknown()) }).parse(json).features
  for (const f of features) {
    const r = ReverseFeature.safeParse(f)
    if (!r.success) continue
    const p = r.data.properties
    const name = p.name ?? p.street ?? p.city ?? p.county ?? p.state ?? 'Dropped pin'
    const context = [p.city ?? p.county, p.state, p.country].filter((x, i, a) => x && x !== name && a.indexOf(x) === i).join(', ')
    return { name, region: p.state ?? null, context, countryCode: p.countrycode.toUpperCase(), lat, lon, osmRef: null }
  }
  return null
}

export async function reverseGeocode(lat: number, lon: number, signal?: AbortSignal): Promise<PlaceSuggestion | null> {
  const url = `https://photon.komoot.io/reverse?${new URLSearchParams({ lat: String(lat), lon: String(lon), limit: '1', lang: 'en' })}`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Lookup failed (${res.status})`)
  return parseReverse(await res.json(), lat, lon)
}

// shortcut: public komoot instance has fair-use limits; switch to self-hosted Photon if we hit them.
/** near = [lon, lat]: ranks results around it first (zoom 5 ≈ country-wide), e.g. Kolkata's Victoria Memorial over London's. */
export async function geocode(query: string, signal?: AbortSignal, near?: [number, number]): Promise<PlaceSuggestion[]> {
  const bias: Record<string, string> = near ? { lon: String(near[0]), lat: String(near[1]), zoom: '5' } : {}
  const url = `https://photon.komoot.io/api/?${new URLSearchParams({ q: query, limit: '8', lang: 'en', ...bias })}`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Search failed (${res.status})`)
  return parsePhoton(await res.json())
}
