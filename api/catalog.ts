// Vercel Edge Function: the whole Hot Lists catalogue in one response, cached on Vercel's CDN.
// Only public reference data goes through here; private user data never does, so a shared cache is safe.
export const config = { runtime: 'edge' }

export const CATALOG_SELECT = 'id,slug,name,description,source_reference,kind,sort,collection_places(position,places(*))'

// The CDN keeps it a day and serves the old copy for up to a week while refreshing in the background;
// browsers re-check after 5 minutes. The catalogue only changes with a migration.
export const CACHE_CONTROL = 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800'

export async function handle(url: string | undefined, key: string | undefined, fetchFn: typeof fetch = fetch): Promise<Response> {
  if (!url || !key) return Response.json({ error: 'not configured' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  let res: Response
  try {
    res = await fetchFn(`${url}/rest/v1/collections?select=${CATALOG_SELECT}&order=sort`, { headers: { apikey: key }, signal: AbortSignal.timeout(8000) })
  } catch {
    return Response.json({ error: 'upstream unreachable' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }
  // Never cache a failure: the client falls back to querying Supabase directly.
  if (!res.ok) return Response.json({ error: `upstream ${res.status}` }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  return new Response(await res.text(), { headers: { 'Content-Type': 'application/json', 'Cache-Control': CACHE_CONTROL } })
}

export default function handler() {
  return handle(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY)
}
