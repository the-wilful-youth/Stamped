import { describe, expect, it, vi } from 'vitest'
import type { LinkedDestination } from '../../domain/progress'
import type { QueuedVisit } from './visitQueue'

// The module imports the Supabase client, which needs env vars CI doesn't have; nothing tested here uses it.
vi.mock('../../lib/supabase', () => ({ supabase: {} }))
vi.mock('../../lib/errorReport', () => ({ reportError: vi.fn() }))
const { supabase } = (await import('../../lib/supabase')) as unknown as { supabase: Record<string, unknown> }
const { followListsOf, recordCatalogPlace, selectCatalogLists, selectCatalogPlaces, selectHotList, selectHotLists, withQueued } = await import('./queries')
type CatalogRow = import('./queries').CatalogRow

const place = (id: string, name: string) => ({ id, slug: id, name, alternate_names: [], city: null, region: 'Uttarakhand', country_code: 'IN', lat: 30, lon: 79, verification_status: 'verified', source_reference: 'src', notes: null })
const rows: CatalogRow[] = [
  {
    id: 'c1', slug: 'panch-kedar', name: 'Panch Kedar', description: 'Five temples', source_reference: 'Wikipedia', kind: 'sacred',
    // Arrive out of order: the list's own order is `position`.
    collection_places: [{ position: 2, places: place('tungnath', 'Tungnath') }, { position: 1, places: place('kedarnath', 'Kedarnath') }],
  },
  {
    id: 'c2', slug: 'chota-char-dham', name: 'Chota Char Dham', description: null, source_reference: 'Wikipedia',
    collection_places: [{ position: 1, places: place('kedarnath', 'Kedarnath') }],
  },
]

describe('catalogue selectors', () => {
  it('orders each list by position, defaults kind to sacred, and maps snake_case fields', () => {
    const lists = selectCatalogLists(rows)
    expect(lists[0].places.map((p) => p.slug)).toEqual(['kedarnath', 'tungnath'])
    expect(lists[1].kind).toBe('sacred')
    expect(lists[0].places[0]).toMatchObject({ countryCode: 'IN', verification: 'verified', source: 'src', alternateNames: [], city: null })
  })

  it('finds one list by slug, or null', () => {
    expect(selectHotList(rows, 'panch-kedar')?.places.map((p) => p.name)).toEqual(['Kedarnath', 'Tungnath'])
    expect(selectHotList(rows, 'missing')).toBeNull()
  })

  it('lists each site once, with every list it belongs to', () => {
    const kedarnath = selectCatalogPlaces(rows).find((p) => p.id === 'kedarnath')
    expect(kedarnath?.lists).toEqual(['Panch Kedar', 'Chota Char Dham'])
    expect(selectCatalogPlaces(rows)).toHaveLength(2)
  })

  it('gives the cards their place ids and source', () => {
    expect(selectHotLists(rows)[0]).toMatchObject({ slug: 'panch-kedar', source: 'Wikipedia', placeIds: [{ id: 'tungnath' }, { id: 'kedarnath' }] })
  })
})

describe('withQueued', () => {
  const linked: LinkedDestination[] = [{ id: 'd1', name: 'Kedarnath', lat: 30, lon: 79, placeId: 'kedarnath', status: 'wishlist' }]
  const queued: QueuedVisit = { id: 'q1', placeId: 'kedarnath', status: 'visited', date: null, name: 'Kedarnath', lat: 30, lon: 79, queuedAt: 1 }

  it('returns the same list when nothing is queued', () => {
    expect(withQueued(linked, [])).toBe(linked)
  })

  it('adds queued visits last, so they count over an older status for the same site', () => {
    const merged = withQueued(linked, [queued])
    expect(merged.map((d) => [d.id, d.status])).toEqual([['d1', 'wishlist'], ['queued:q1', 'visited']])
  })
})

describe('recordCatalogPlace', () => {
  const v = { placeId: 'kedarnath', status: 'visited' as const, date: '2026-10-01', place: { name: 'Kedarnath', lat: 30.7, lon: 79.1 } }
  const offline = { message: 'TypeError: Failed to fetch', code: '' } // what postgrest-js returns with no connection
  const refused = { message: 'place not found', code: 'P0001' }

  it('saves when the send works', async () => {
    const queue = vi.fn()
    expect(await recordCatalogPlace(v, 'u1', async () => {}, queue)).toBe('saved')
    expect(queue).not.toHaveBeenCalled()
  })

  it('queues on this device when there is no connection', async () => {
    const queue = vi.fn(async () => {})
    expect(await recordCatalogPlace(v, 'u1', () => Promise.reject(offline), queue)).toBe('queued')
    expect(queue).toHaveBeenCalledWith('u1', { placeId: 'kedarnath', status: 'visited', date: '2026-10-01', name: 'Kedarnath', lat: 30.7, lon: 79.1 })
  })

  it('throws, never queues, when the server refuses, the site details are missing, or nobody is signed in', async () => {
    const queue = vi.fn()
    await expect(recordCatalogPlace(v, 'u1', () => Promise.reject(refused), queue)).rejects.toBe(refused)
    await expect(recordCatalogPlace({ ...v, place: undefined }, 'u1', () => Promise.reject(offline), queue)).rejects.toBe(offline)
    await expect(recordCatalogPlace(v, undefined, () => Promise.reject(offline), queue)).rejects.toBe(offline)
    expect(queue).not.toHaveBeenCalled()
  })

  it('surfaces a failure to store the queued visit instead of claiming it is safe', async () => {
    const storageBlocked = new Error("This device can't save visits offline (storage is blocked).")
    await expect(recordCatalogPlace(v, 'u1', () => Promise.reject(offline), () => Promise.reject(storageBlocked))).rejects.toBe(storageBlocked)
  })
})

describe('followListsOf', () => {
  const fake = (lists: { collection_id: string }[], followError: unknown = null) => {
    const upsert = vi.fn(async () => ({ error: followError }))
    supabase.from = vi.fn((table: string) =>
      table === 'collection_places' ? { select: () => ({ eq: async () => ({ data: lists, error: null }) }) } : { upsert },
    )
    return upsert
  }
  it('follows every list the site is on, keeping existing follows', async () => {
    const upsert = fake([{ collection_id: 'c1' }, { collection_id: 'c2' }])
    await followListsOf('kedarnath')
    expect(upsert).toHaveBeenCalledWith([{ collection_id: 'c1' }, { collection_id: 'c2' }], { onConflict: 'user_id,collection_id', ignoreDuplicates: true })
  })
  it('does nothing for a site on no list, and never throws', async () => {
    const upsert = fake([])
    await followListsOf('nowhere')
    expect(upsert).not.toHaveBeenCalled()
    fake([{ collection_id: 'c1' }], new Error('denied'))
    await expect(followListsOf('kedarnath')).resolves.toBeUndefined()
  })
})
