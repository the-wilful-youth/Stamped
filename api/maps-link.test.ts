import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RATE_LIMIT_MAX, resetRateLimits } from './geocode'
import handler, { handleMapsLink } from './maps-link'

const BASE = 'https://stamped.example/api/maps-link?url='
const redirect = (to: string) => new Response(null, { status: 302, headers: { location: to } })
const chain = (...responses: Response[]) => vi.fn(async () => responses.shift() ?? new Response('', { status: 200 })) as unknown as typeof fetch & ReturnType<typeof vi.fn>

describe('/api/maps-link', () => {
  beforeEach(() => resetRateLimits())
  it('expands a short link to the full Google Maps URL, cacheable', async () => {
    const full = 'https://www.google.com/maps/place/Kedarnath+Temple/@30.73,79.06,17z/data=!3d30.7352!4d79.0669'
    const f = chain(redirect(full))
    const res = await handleMapsLink(BASE + encodeURIComponent('https://maps.app.goo.gl/AbC123'), f)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ url: full })
    expect(res.headers.get('Cache-Control')).toContain('s-maxage')
    expect(f).toHaveBeenCalledWith('https://maps.app.goo.gl/AbC123', expect.objectContaining({ redirect: 'manual', signal: expect.any(AbortSignal) }))
  })

  it('follows a share.google link through its google.com hop to the search', async () => {
    const search = 'https://www.google.com/search?kgmid=/g/11tmkfz3wr&q=Devalsari+Temple'
    const f = chain(redirect('https://www.google.com/share.google?q=V66UZk1fYMdB5Z5n3'), redirect(search))
    const res = await handleMapsLink(BASE + encodeURIComponent('https://share.google/V66UZk1fYMdB5Z5n3'), f)
    expect(await res.json()).toEqual({ url: search })
    expect(f).toHaveBeenCalledTimes(2)
  })

  it('unwraps the consent interstitial', async () => {
    const full = 'https://www.google.com/maps/@30.73,79.06,15z'
    const res = await handleMapsLink(BASE + encodeURIComponent('https://maps.app.goo.gl/x'), chain(redirect(`https://consent.google.com/m?continue=${encodeURIComponent(full)}`)))
    expect(await res.json()).toEqual({ url: full })
  })

  it('refuses anything but a Google short link, without fetching', async () => {
    const f = chain()
    for (const u of ['https://evil.example/x', 'http://maps.app.goo.gl/x', 'https://goo.gl/notmaps', 'https://www.google.com/maps/@1,2,3z', 'not a url', 'https://maps.app.goo.gl/' + 'a'.repeat(400)]) {
      expect((await handleMapsLink(BASE + encodeURIComponent(u), f)).status, u).toBe(400)
    }
    expect(f).not.toHaveBeenCalled()
  })

  it('never follows a redirect off Google', async () => {
    const f = chain(redirect('https://evil.example/steal'))
    const res = await handleMapsLink(BASE + encodeURIComponent('https://maps.app.goo.gl/x'), f)
    expect(res.status).toBe(422)
    expect(f).toHaveBeenCalledTimes(1)
  })

  it('rejects cross-origin callers', async () => {
    const res = await handleMapsLink(BASE + encodeURIComponent('https://maps.app.goo.gl/x'), chain(), new Headers({ Origin: 'https://evil.example' }))
    expect(res.status).toBe(403)
  })

  it('reports an unreachable upstream', async () => {
    const f = vi.fn(async () => { throw new TypeError('fetch failed') }) as unknown as typeof fetch
    expect((await handleMapsLink(BASE + encodeURIComponent('https://maps.app.goo.gl/x'), f)).status).toBe(502)
  })

  it('handles malformed consent interstitial continue URLs without throwing 500', async () => {
    const f = chain(redirect('https://consent.google.com/m?continue=not%20a%20valid%20url'))
    expect((await handleMapsLink(BASE + encodeURIComponent('https://maps.app.goo.gl/x'), f)).status).toBe(422)
  })

  it('rejects non-GET methods', async () => {
    const req = new Request(BASE + encodeURIComponent('https://maps.app.goo.gl/x'), { method: 'POST' })
    expect((await handler(req)).status).toBe(405)
  })

  it('rate-limits repeated requests per IP with 429 and Retry-After', async () => {
    const full = 'https://www.google.com/maps/@30.73,79.06,15z'
    const headers = new Headers({ 'x-real-ip': '203.0.113.9' })
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      const res = await handleMapsLink(BASE + encodeURIComponent('https://maps.app.goo.gl/x'), chain(redirect(full)), headers)
      expect(res.status).toBe(200)
    }
    const blocked = await handleMapsLink(BASE + encodeURIComponent('https://maps.app.goo.gl/x'), chain(redirect(full)), headers)
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('Retry-After')).toBeTruthy()
  })
})
