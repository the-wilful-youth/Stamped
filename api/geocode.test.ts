import { describe, expect, it } from 'vitest'
import { CACHE_CONTROL, handleGeocode } from './geocode'

const fakeFetch = (status: number, body: unknown) =>
  (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

describe('/api/geocode', () => {
  it('returns 204 no-store when no provider keys are configured', async () => {
    const res = await handleGeocode('https://stamped.example/api/geocode?q=varanasi&india=1', {})
    expect(res.status).toBe(204)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })

  it('rejects too-short or cross-origin requests without calling upstream', async () => {
    const shortRes = await handleGeocode('https://stamped.example/api/geocode?q=ab', { locationIqKey: 'k' })
    expect(shortRes.status).toBe(400)
    expect(shortRes.headers.get('Cache-Control')).toBe('no-store')

    const crossRes = await handleGeocode(
      'https://stamped.example/api/geocode?q=varanasi',
      { locationIqKey: 'k' },
      fakeFetch(200, []),
      new Headers({ Origin: 'https://evil.example' }),
    )
    expect(crossRes.status).toBe(403)
    expect(crossRes.headers.get('Cache-Control')).toBe('no-store')
  })

  it('returns normalized Ola results with cache headers when configured', async () => {
    const body = {
      predictions: [
        {
          description: 'Kashi Vishwanath, Varanasi, Uttar Pradesh, India',
          structured_formatting: { main_text: 'Kashi Vishwanath', secondary_text: 'Varanasi, Uttar Pradesh, India' },
          geometry: { location: { lat: 25.3108, lng: 83.0106 } },
        },
        {
          description: 'Paris, France',
          structured_formatting: { main_text: 'Paris', secondary_text: 'Île-de-France, France' },
          geometry: { location: { lat: 48.8566, lng: 2.3522 } },
        },
      ],
    }
    const res = await handleGeocode(
      'https://stamped.example/api/geocode?q=kashi&india=1',
      { olaKey: 'ola-test' },
      fakeFetch(200, body),
      new Headers({ Origin: 'https://stamped.example' }),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe(CACHE_CONTROL)
    const json = await res.json()
    expect(json.provider).toBe('ola')
    expect(json.results).toHaveLength(1) // Paris, France is dropped, not mislabelled as India
    expect(json.results[0]).toMatchObject({ name: 'Kashi Vishwanath', countryCode: 'IN', region: 'Uttar Pradesh' })
  })

  it('falls through to LocationIQ, then 204, when an upstream throws', async () => {
    const boom = (async () => { throw new Error('network') }) as unknown as typeof fetch
    const res = await handleGeocode('https://stamped.example/api/geocode?q=kashi&india=1', { olaKey: 'o', locationIqKey: 'l' }, boom)
    expect(res.status).toBe(204)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })

  it('parses LocationIQ results and drops malformed entries', async () => {
    const body = [
      {
        name: 'Taj Mahal',
        display_name: 'Taj Mahal, Agra, Uttar Pradesh, India',
        lat: '27.1751',
        lon: '78.0421',
        address: { city: 'Agra', state: 'Uttar Pradesh', country: 'India', country_code: 'in' },
      },
      { name: 'Broken', display_name: 'Broken', lat: 'nope', lon: '78', address: { country_code: 'in' } },
    ]
    const res = await handleGeocode(
      'https://stamped.example/api/geocode?q=taj%20mahal&india=0',
      { locationIqKey: 'liq-test' },
      fakeFetch(200, body),
    )
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.provider).toBe('locationiq')
    expect(json.results).toHaveLength(1)
    expect(json.results[0]).toMatchObject({ name: 'Taj Mahal', countryCode: 'IN', region: 'Uttar Pradesh' })
  })
})
