// Place search via Photon (OpenStreetMap). Results are only suggestions until the user saves one.
import { z } from 'zod'

export interface PlaceSuggestion {
  name: string
  region: string | null // state / province
  context: string // "Dehradun, Uttarakhand, India" for display
  countryCode: string
  lat: number
  lon: number
  osmRef: string // N123 / W45 / R6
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

// shortcut: public komoot instance has fair-use limits; switch to self-hosted Photon if we hit them.
export async function geocode(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const url = `https://photon.komoot.io/api/?${new URLSearchParams({ q: query, limit: '8', lang: 'en' })}`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Search failed (${res.status})`)
  return parsePhoton(await res.json())
}
