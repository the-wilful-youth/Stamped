// Optional Vercel Edge Function proxy for Indian-optimized geocoders (Ola Maps or LocationIQ).
// Keeps API keys strictly server-side (never exposed via VITE_* variables).
// When neither key is configured, returns 204 so the client falls back to Photon.
export const config = { runtime: 'edge' }

export interface EdgePlaceSuggestion {
  name: string
  region: string | null
  context: string
  countryCode: string
  lat: number
  lon: number
  osmRef: string | null
}

export const CACHE_CONTROL = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'

// Ola gives a country name, not a code: keep only results it says are in India rather than guess.
const isInIndia = (secondary: string) => secondary.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).at(-1) === 'india'

function parseOlaAutocomplete(json: unknown): EdgePlaceSuggestion[] {
  const preds = (json as { predictions?: Record<string, unknown>[] } | null)?.predictions
  if (!Array.isArray(preds)) return []
  return preds.flatMap((p) => {
    const geom = p.geometry as { location?: { lat?: number; lng?: number } } | undefined
    const lat = geom?.location?.lat
    const lon = geom?.location?.lng
    const fmt = p.structured_formatting as { main_text?: string; secondary_text?: string } | undefined
    const name = (typeof fmt?.main_text === 'string' && fmt.main_text.trim()) || (typeof p.description === 'string' ? p.description.split(',')[0].trim() : '')
    if (!name || typeof lat !== 'number' || typeof lon !== 'number') return []
    const secondary = typeof fmt?.secondary_text === 'string' ? fmt.secondary_text.trim() : ''
    if (!isInIndia(secondary)) return []
    const parts = secondary.split(',').map((s) => s.trim()).filter(Boolean)
    const region = parts.length >= 2 ? parts[parts.length - 2].slice(0, 200) : null
    return [{ name: name.slice(0, 200), region, context: secondary, countryCode: 'IN', lat, lon, osmRef: null }]
  })
}

function parseLocationIq(json: unknown): EdgePlaceSuggestion[] {
  if (!Array.isArray(json)) return []
  return json.flatMap((raw) => {
    const item = raw as Record<string, unknown>
    const lat = Number(item.lat)
    const lon = Number(item.lon)
    const addr = (item.address ?? {}) as Record<string, string | undefined>
    const cc = addr.country_code?.toUpperCase()
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !cc || !/^[A-Z]{2}$/.test(cc)) return []
    const display = typeof item.display_name === 'string' ? item.display_name : ''
    const name = (typeof item.name === 'string' && item.name.trim()) || display.split(',')[0]?.trim() || ''
    if (!name) return []
    const region = addr.state?.slice(0, 200) ?? null
    const context = [addr.city ?? addr.town ?? addr.village ?? addr.county, addr.state, addr.country]
      .filter((x, i, a): x is string => Boolean(x) && x !== name && a.indexOf(x) === i)
      .join(', ')
    return [{ name: name.slice(0, 200), region, context, countryCode: cc, lat, lon, osmRef: null }]
  })
}

function isAllowedOrigin(reqUrl: string, headers: Headers): boolean {
  const origin = headers.get('origin')
  if (!origin) return true // same-origin GETs in some browsers omit Origin
  try {
    return new URL(origin).host === new URL(reqUrl).host
  } catch {
    return false
  }
}

export async function handleGeocode(
  reqUrl: string,
  env: { olaKey?: string; locationIqKey?: string },
  fetchFn: typeof fetch = fetch,
  headers: Headers = new Headers(),
): Promise<Response> {
  if (!isAllowedOrigin(reqUrl, headers)) {
    return Response.json({ error: 'forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
  }
  const u = new URL(reqUrl)
  const q = (u.searchParams.get('q') ?? '').trim()
  const india = u.searchParams.get('india') === '1'
  if (q.length < 3 || q.length > 120) {
    return Response.json({ error: 'invalid query' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }

  // Prefer Ola Maps for India-focused searches when configured.
  if (env.olaKey && india) {
    const apiUrl = `https://api.olamaps.io/places/v1/autocomplete?${new URLSearchParams({ input: q, api_key: env.olaKey })}`
    try {
      const res = await fetchFn(apiUrl)
      const results = res.ok ? parseOlaAutocomplete(await res.json()) : []
      if (results.length > 0) {
        return Response.json({ provider: 'ola', results }, { headers: { 'Cache-Control': CACHE_CONTROL } })
      }
    } catch {
      // Ola down or bad JSON: try LocationIQ next.
    }
  }

  if (env.locationIqKey) {
    const params: Record<string, string> = {
      key: env.locationIqKey,
      q,
      format: 'json',
      addressdetails: '1',
      limit: '8',
    }
    const apiUrl = `https://us1.locationiq.com/v1/search?${new URLSearchParams(params)}`
    try {
      const res = await fetchFn(apiUrl)
      if (res.ok) {
        const results = parseLocationIq(await res.json())
        return Response.json({ provider: 'locationiq', results }, { headers: { 'Cache-Control': CACHE_CONTROL } })
      }
    } catch {
      // Network or JSON failure: answer 204 so the client uses Photon.
    }
  }

  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}

export default function handler(req: Request) {
  if (req.method !== 'GET') {
    return Response.json({ error: 'method not allowed' }, { status: 405, headers: { 'Cache-Control': 'no-store' } })
  }
  return handleGeocode(
    req.url,
    {
      olaKey: process.env.OLA_MAPS_API_KEY,
      locationIqKey: process.env.LOCATIONIQ_API_KEY,
    },
    fetch,
    req.headers,
  )
}
