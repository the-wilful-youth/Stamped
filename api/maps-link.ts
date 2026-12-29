// Expands a Google Maps short link (maps.app.goo.gl/…) to the full URL, which the browser can't do itself
// (cross-origin redirects are opaque). Only Google's short-link hosts are fetched, and only redirects that stay on
// Google are followed, so this can't be used to reach other servers. The client reads the coordinates from the result.
import { isGoogleHost, isShortLink } from '../src/lib/mapsLink.ts'
import { UPSTREAM_TIMEOUT_MS, checkRateLimit, clientIp, isAllowedOrigin } from './geocode.ts'

export const config = { runtime: 'edge' }

const MAX_HOPS = 4
const json = (body: unknown, status: number, cache = 'no-store', extra: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': cache, ...extra } })

export interface MapsLinkEnv {
  upstashUrl?: string
  upstashToken?: string
}

export async function handleMapsLink(
  reqUrl: string,
  fetchFn: typeof fetch = fetch,
  headers: Headers = new Headers(),
  env: MapsLinkEnv = {},
): Promise<Response> {
  if (!isAllowedOrigin(reqUrl, headers)) return json({ error: 'forbidden' }, 403)
  let raw = ''
  try {
    raw = new URL(reqUrl).searchParams.get('url') ?? ''
  } catch {
    return json({ error: 'not a short link' }, 400)
  }
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return json({ error: 'not a short link' }, 400)
  }
  if (raw.length > 300 || !isShortLink(url)) return json({ error: 'not a short link' }, 400)

  const rl = await checkRateLimit(clientIp(headers), env, fetchFn, 'maps-link')
  if (!rl.allowed) return json({ error: 'rate limit exceeded' }, 429, 'no-store', { 'Retry-After': String(rl.retryAfter) })

  for (let hop = 0; hop < MAX_HOPS && isShortLink(url); hop++) {
    let res: Response
    try {
      res = await fetchFn(url.href, { redirect: 'manual', signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) })
    } catch {
      return json({ error: 'upstream unreachable' }, 502)
    }
    const location = res.headers.get('location')
    if (res.status < 300 || res.status >= 400 || !location) break
    let next: URL
    try {
      next = new URL(location, url)
      // EU-style consent interstitial: the real destination is in ?continue=
      const cont = next.hostname === 'consent.google.com' ? next.searchParams.get('continue') : null
      if (cont) next = new URL(cont)
    } catch {
      break
    }
    if (next.protocol !== 'https:' || !(isShortLink(next) || isGoogleHost(next.hostname))) break // never follow off Google
    url = next
  }
  if (isShortLink(url)) return json({ error: 'could not expand' }, 422)
  // The same short link always expands the same way: let the CDN keep it a day.
  return json({ url: url.href }, 200, 'public, max-age=86400, s-maxage=86400')
}

export default function handler(req: Request) {
  if (req.method !== 'GET') return json({ error: 'method not allowed' }, 405)
  return handleMapsLink(req.url, fetch, req.headers, {
    upstashUrl: process.env.UPSTASH_REDIS_REST_URL,
    upstashToken: process.env.UPSTASH_REDIS_REST_TOKEN,
  })
}
