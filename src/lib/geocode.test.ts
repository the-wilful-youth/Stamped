import { describe, expect, it, test } from 'vitest'
import { parsePhoton } from './geocode'

const feature = (props: Record<string, unknown>, coords: unknown = [78.0162, 30.3573]) => ({ geometry: { coordinates: coords }, properties: props })
const tapkeshwar = { name: 'Tapkeshwar Temple', osm_type: 'N', osm_id: 123, countrycode: 'in', city: 'Dehradun', state: 'Uttarakhand', country: 'India' }

test('maps a Photon feature to a suggestion', () => {
  expect(parsePhoton({ features: [feature(tapkeshwar)] })).toEqual([
    { name: 'Tapkeshwar Temple', region: 'Uttarakhand', context: 'Dehradun, Uttarakhand, India', countryCode: 'IN', lat: 30.3573, lon: 78.0162, osmRef: 'N123' },
  ])
})

test('drops malformed or unnamed features instead of trusting them', () => {
  const bad = [
    feature({ ...tapkeshwar, name: undefined }),
    feature({ ...tapkeshwar, countrycode: 'IND' }),
    feature({ ...tapkeshwar, osm_type: 'X' }),
    feature(tapkeshwar, [200, 30]),
    feature({ ...tapkeshwar, state: 'x'.repeat(201) }), // longer than the database allows for region
    { nonsense: true },
  ]
  expect(parsePhoton({ features: [...bad, feature(tapkeshwar)] })).toHaveLength(1)
  expect(() => parsePhoton({ oops: 1 })).toThrow()
})

test('context skips parts equal to the name', () => {
  expect(parsePhoton({ features: [feature({ name: 'Dehradun', osm_type: 'R', osm_id: 1, countrycode: 'IN', city: 'Dehradun', state: 'Uttarakhand' })] })[0].context).toBe('Uttarakhand')
})

describe('parseReverse', () => {
  const at = (properties: Record<string, unknown>) => ({ features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [78.06, 30.38] }, properties }] })

  it('keeps the clicked point, drops the OSM id, and suggests the nearest name', async () => {
    const { parseReverse } = await import('./geocode')
    const p = parseReverse(at({ name: "Robber's Cave", city: 'Dehradun', state: 'Uttarakhand', country: 'India', countrycode: 'in' }), 30.3755, 78.0601)
    expect(p).toEqual({ name: "Robber's Cave", region: 'Uttarakhand', context: 'Dehradun, Uttarakhand, India', countryCode: 'IN', lat: 30.3755, lon: 78.0601, osmRef: null })
  })

  it('falls back to street, then town, for unnamed features', async () => {
    const { parseReverse } = await import('./geocode')
    expect(parseReverse(at({ street: 'Rajpur Road', city: 'Dehradun', countrycode: 'IN' }), 30, 78)?.name).toBe('Rajpur Road')
    expect(parseReverse(at({ city: 'Dehradun', countrycode: 'IN' }), 30, 78)?.name).toBe('Dehradun')
  })

  it('returns null when there is no usable country (e.g. open sea)', async () => {
    const { parseReverse } = await import('./geocode')
    expect(parseReverse({ features: [] }, 10, 70)).toBeNull()
    expect(parseReverse(at({ name: 'Somewhere' }), 10, 70)).toBeNull()
  })
})

describe('India search upgrades', () => {
  it('detects when the map center is near India', async () => {
    const { isNearIndia } = await import('./geocode')
    expect(isNearIndia([78.96, 20.59])).toBe(true)
    expect(isNearIndia([-0.12, 51.5])).toBe(false)
    expect(isNearIndia(undefined)).toBe(false)
  })

  it('validates proxy results with Zod and drops malformed items', async () => {
    const { parseProxyResults } = await import('./geocode')
    const out = parseProxyResults({
      results: [
        { name: 'Taj Mahal', region: 'Uttar Pradesh', context: 'Agra, India', countryCode: 'IN', lat: 27.1751, lon: 78.0421, osmRef: null },
        { name: 'Bad coords', region: null, context: '', countryCode: 'IN', lat: 999, lon: 0, osmRef: null },
        { name: 'Bad country', region: null, context: '', countryCode: 'ind', lat: 20, lon: 78, osmRef: null },
      ],
    })
    expect(out).toHaveLength(1)
    expect(out[0].name).toBe('Taj Mahal')
    expect(parseProxyResults({ nope: true })).toEqual([])
  })

  it('matches curated Hot Lists catalogue places including alternate names', async () => {
    const { searchCatalogPlaces } = await import('./geocode')
    const hits = searchCatalogPlaces('kashi', [
      {
        id: 'p1',
        name: 'Kashi Vishwanath Temple',
        alternateNames: ['Vishweshwara'],
        region: 'Uttar Pradesh',
        countryCode: 'IN',
        lat: 25.3108,
        lon: 83.0106,
        listName: '12 Jyotirlingas',
        listSlug: '12-jyotirlingas',
        sacred: true,
      },
      {
        id: 'p2',
        name: 'Varanasi',
        alternateNames: ['Kashi', 'Banaras'],
        region: 'Uttar Pradesh',
        countryCode: 'IN',
        lat: 25.3189,
        lon: 83.0128,
        listName: 'Sapta Puri',
        listSlug: 'sapta-puri',
        sacred: true,
      },
    ])
    expect(hits.map((h) => h.name)).toEqual(['Kashi Vishwanath Temple', 'Varanasi'])
  })

  it('merges catalogue and geocoder results without duplicates', async () => {
    const { mergeSuggestions } = await import('./geocode')
    const a = { name: 'Kedarnath Temple', region: 'Uttarakhand', context: '12 Jyotirlingas', countryCode: 'IN', lat: 30.7352, lon: 79.0669, osmRef: null, catalogSlug: '12-jyotirlingas' }
    const dup = { name: 'Kedarnath Temple', region: 'Uttarakhand', context: 'Rudraprayag, Uttarakhand, India', countryCode: 'IN', lat: 30.7354, lon: 79.0670, osmRef: 'W226843462' }
    const other = { name: 'Gaurikund', region: 'Uttarakhand', context: 'Rudraprayag, Uttarakhand, India', countryCode: 'IN', lat: 30.6525, lon: 79.0258, osmRef: 'N99' }
    expect(mergeSuggestions([a], [dup, other]).map((x) => x.name)).toEqual(['Kedarnath Temple', 'Gaurikund'])
  })
})
