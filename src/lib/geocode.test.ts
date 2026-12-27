import { expect, test } from 'vitest'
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
