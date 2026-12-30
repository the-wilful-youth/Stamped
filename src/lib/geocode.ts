// Place search via local Hot Lists catalogue, optional Edge proxy (Ola Maps / LocationIQ),
// and Photon (OpenStreetMap). Results are only suggestions until saved.
import { z } from 'zod'

export interface PlaceSuggestion {
  name: string
  region: string | null // state / province
  context: string // "Dehradun, Uttarakhand, India" for display
  countryCode: string
  lat: number
  lon: number
  osmRef: string | null // N123 / W45 / R6; null for a pin dropped on the map or catalogue match
  catalogSlug?: string // set when matched from Stamped's curated Hot Lists catalogue
  catalogPlaceId?: string // the Hot List site it is; saving then counts it toward that site's lists
  sacred?: boolean
}

const ProxySuggestion = z.object({
  name: z.string().min(1).max(200),
  region: z.string().max(200).nullable(),
  context: z.string().max(400),
  countryCode: z.string().regex(/^[A-Z]{2}$/),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  osmRef: z.string().max(40).nullable(),
})

/** Validates results returned by our own /api/geocode Edge proxy, dropping anything malformed. */
export function parseProxyResults(json: unknown): PlaceSuggestion[] {
  const parsed = z.object({ results: z.array(z.unknown()) }).safeParse(json)
  if (!parsed.success) return []
  return parsed.data.results.flatMap((raw) => {
    const r = ProxySuggestion.safeParse(raw)
    return r.success ? [r.data] : []
  })
}

// Bounding box covering India [minLon, minLat, maxLon, maxLat] — used only to tell the optional
// Edge proxy when to prefer Ola Maps, never to filter out non-Indian places like "Paris".
export const INDIA_BBOX: [number, number, number, number] = [68.1, 6.7, 97.4, 37.1]

export function isNearIndia(near?: [number, number]): boolean {
  if (!near) return false
  const [lon, lat] = near
  return lon >= INDIA_BBOX[0] && lon <= INDIA_BBOX[2] && lat >= INDIA_BBOX[1] && lat <= INDIA_BBOX[3]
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

export interface SearchableCatalogPlace {
  id: string
  name: string
  alternateNames: string[]
  region: string | null
  countryCode: string
  lat: number
  lon: number
  listName: string
  listSlug: string
  sacred: boolean
}

/**
 * Instant local search across Stamped's curated Hot Lists catalogue (including alternate_names
 * such as "Kashi", "Jwala Ji", "Konark Sun Temple"). Zero network calls.
 */
export function searchCatalogPlaces(query: string, places: SearchableCatalogPlace[], limit = 5): PlaceSuggestion[] {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  const seen = new Set<string>()
  const scored: { score: number; suggestion: PlaceSuggestion }[] = []

  for (const p of places) {
    if (seen.has(p.id)) continue
    const nameL = p.name.toLowerCase()
    const altsL = p.alternateNames.map((a) => a.toLowerCase())
    const regionL = (p.region ?? '').toLowerCase()
    let score = 0
    if (nameL.startsWith(q)) score = 4
    else if (altsL.some((a) => a.startsWith(q))) score = 3
    else if (nameL.includes(q)) score = 2
    else if (altsL.some((a) => a.includes(q)) || regionL.includes(q)) score = 1
    if (score === 0) continue
    seen.add(p.id)
    const context = [p.region, p.listName].filter(Boolean).join(' · ')
    scored.push({
      score,
      suggestion: {
        name: p.name,
        region: p.region,
        context,
        countryCode: p.countryCode,
        lat: p.lat,
        lon: p.lon,
        osmRef: null,
        catalogSlug: p.listSlug,
        catalogPlaceId: p.id,
        sacred: p.sacred,
      },
    })
  }

  return scored
    .sort((a, b) => b.score - a.score || a.suggestion.name.localeCompare(b.suggestion.name))
    .slice(0, limit)
    .map((x) => x.suggestion)
}

/** Merges primary (e.g. local catalogue) and secondary (geocoder) results, dropping near-duplicates. */
export function mergeSuggestions(primary: PlaceSuggestion[], secondary: PlaceSuggestion[], limit = 10): PlaceSuggestion[] {
  const out: PlaceSuggestion[] = [...primary]
  for (const s of secondary) {
    const dup = out.some(
      (e) =>
        (e.osmRef && s.osmRef && e.osmRef === s.osmRef) ||
        (e.name.toLowerCase() === s.name.toLowerCase() && Math.abs(e.lat - s.lat) < 0.02 && Math.abs(e.lon - s.lon) < 0.02),
    )
    if (!dup) out.push(s)
    if (out.length >= limit) break
  }
  return out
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

/** A stalled lookup gives up after 8 s (patchy signal would otherwise leave "Looking up…" up forever), or when the caller cancels. */
const withTimeout = (signal?: AbortSignal) => (signal ? AbortSignal.any([signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000))

export async function reverseGeocode(lat: number, lon: number, signal?: AbortSignal): Promise<PlaceSuggestion | null> {
  // radius 10 km: the default finds nothing in rural India (e.g. 22°N 80°E), the very places pins are for; open sea still returns nothing.
  const url = `https://photon.komoot.io/reverse?${new URLSearchParams({ lat: String(lat), lon: String(lon), limit: '1', lang: 'en', radius: '10' })}`
  const res = await fetch(url, { signal: withTimeout(signal) })
  if (!res.ok) throw new Error(`Lookup failed (${res.status})`)
  return parseReverse(await res.json(), lat, lon)
}

async function fetchPhoton(query: string, signal: AbortSignal | undefined, near: [number, number] | undefined, lang: 'en' | null): Promise<PlaceSuggestion[]> {
  const params: Record<string, string> = { q: query, limit: '8' }
  if (lang) params.lang = lang
  // Ranking bias only (no hard bbox), so places outside India like "Paris" remain findable on India view.
  if (near) {
    params.lon = String(near[0])
    params.lat = String(near[1])
    params.zoom = '5'
  }
  const res = await fetch(`https://photon.komoot.io/api/?${new URLSearchParams(params)}`, { signal: withTimeout(signal) })
  if (!res.ok) throw new Error(`Search failed (${res.status})`)
  return parsePhoton(await res.json())
}

/**
 * Multi-tier place search:
 * 1. Optional Edge proxy (/api/geocode — Ola Maps / LocationIQ when keys are configured in Vercel).
 * 2. Photon (OpenStreetMap) with location ranking bias (no hard bbox filter).
 * 3. Photon retry without `lang=en` so regional-script-only Indian OSM tags still match.
 */
export async function geocode(query: string, signal?: AbortSignal, near?: [number, number]): Promise<PlaceSuggestion[]> {
  const india = isNearIndia(near)

  try {
    const proxyRes = await fetch(`/api/geocode?${new URLSearchParams({ q: query, india: india ? '1' : '0' })}`, { signal: withTimeout(signal) })
    if (proxyRes.ok && proxyRes.status !== 204) {
      const validated = parseProxyResults(await proxyRes.json())
      if (validated.length > 0) return validated
    }
  } catch {
    // Edge proxy unconfigured or offline — fall through to Photon.
  }

  const enResults = await fetchPhoton(query, signal, near, 'en')
  if (enResults.length > 0) return enResults
  // Retry without lang=en to catch places tagged only in regional scripts.
  return fetchPhoton(query, signal, near, null)
}
