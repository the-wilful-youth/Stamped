import { describe, expect, it } from 'vitest'
import { cityHighlights, type CityCatalogList } from './cityHighlights'
import type { LinkedDestination } from './progress'

const lists: CityCatalogList[] = [
  {
    slug: '12-jyotirlingas',
    name: '12 Jyotirlingas',
    places: [
      { id: 'kv', name: 'Kashi Vishwanath Temple', city: 'Varanasi', region: 'Uttar Pradesh', countryCode: 'IN' },
      { id: 'som', name: 'Somnath Temple', city: 'Veraval', region: 'Gujarat', countryCode: 'IN' },
    ],
  },
  {
    slug: '51-shakti-peethas',
    name: '51 Shakti Peethas',
    places: [
      { id: 'vis', name: 'Vishalakshi Temple', city: 'Varanasi', region: 'Uttar Pradesh', countryCode: 'IN' },
      { id: 'kv', name: 'Kashi Vishwanath Temple', city: 'Varanasi', region: 'Uttar Pradesh', countryCode: 'IN' },
    ],
  },
]

const dest = (id: string, placeId: string | null, status: LinkedDestination['status'] = 'visited'): LinkedDestination => ({
  id,
  name: id,
  lat: 0,
  lon: 0,
  placeId,
  status,
})

describe('cityHighlights', () => {
  it('groups and deduplicates curated sites by city name with progress', () => {
    const out = cityHighlights({ name: 'varanasi' }, lists, [dest('d1', 'kv', 'visited')])
    expect(out).not.toBeNull()
    expect(out?.city).toBe('Varanasi')
    expect(out?.total).toBe(2)
    expect(out?.visitedCount).toBe(1)
    expect(out?.complete).toBe(false)
    // Unvisited comes first; shared site carries both list tags.
    expect(out?.items.map((i) => i.id)).toEqual(['vis', 'kv'])
    expect(out?.items[1].lists.map((l) => l.slug)).toEqual(['12-jyotirlingas', '51-shakti-peethas'])
  })

  it('matches the city of a linked destination and detects completion', () => {
    const out = cityHighlights({ name: 'Kashi Mandir', destinationId: 'd1' }, lists, [dest('d1', 'kv'), dest('d2', 'vis')])
    expect(out?.city).toBe('Varanasi')
    expect(out?.complete).toBe(true)
    expect(out?.visitedCount).toBe(2)
  })

  it('returns null when fewer than 2 highlights exist in the city', () => {
    expect(cityHighlights({ name: 'Veraval' }, lists, [])).toBeNull()
    expect(cityHighlights({ name: 'Unknown Town' }, lists, [])).toBeNull()
  })
})
