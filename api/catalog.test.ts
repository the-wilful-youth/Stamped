import { describe, expect, it } from 'vitest'
import { CACHE_CONTROL, handle } from './catalog'

const fakeFetch = (status: number, body: string) => (async () => new Response(body, { status })) as unknown as typeof fetch

describe('/api/catalog', () => {
  it('passes the catalogue through with CDN cache headers', async () => {
    const res = await handle('https://x.supabase.co', 'k', fakeFetch(200, '[{"slug":"char-dham"}]'))
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe(CACHE_CONTROL)
    expect(await res.json()).toEqual([{ slug: 'char-dham' }])
  })

  it('never caches an upstream failure or missing config', async () => {
    for (const res of [await handle('https://x.supabase.co', 'k', fakeFetch(401, '{}')), await handle(undefined, undefined)]) {
      expect(res.ok).toBe(false)
      expect(res.headers.get('Cache-Control')).toBe('no-store')
    }
  })
})
