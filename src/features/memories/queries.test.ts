import { describe, expect, it, vi } from 'vitest'

// The module imports the Supabase client (needs env vars CI doesn't have) and subscribes to auth changes on load.
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } } }))
const { photoChanges, toMemories, toPhotos } = await import('./queries')
type PhotoRow = import('./queries').PhotoRow

const photo = (id: string, taken_at: string | null, created_at: string, extra: Partial<PhotoRow> = {}): PhotoRow => ({
  id, user_id: 'u1', original_name: `${id}.jpg`, original_ext: 'jpg', width: 64, height: 48, taken_at, created_at,
  lat: null, lon: null, caption: null, favourite: false, photo_links: [], ...extra,
})

describe('toPhotos', () => {
  it('orders newest taken first, undated last, ties by newest upload', () => {
    const out = toPhotos([
      photo('undated', null, '2026-12-01T00:00:00Z'),
      photo('old', '2024-03-04T06:00:00Z', '2026-01-01T00:00:00Z'),
      photo('new', '2026-05-01T06:00:00Z', '2026-05-02T00:00:00Z'),
      photo('undated-newer', null, '2026-12-20T00:00:00Z'),
    ])
    expect(out.map((p) => p.id)).toEqual(['new', 'old', 'undated-newer', 'undated'])
  })

  it('maps fields, defaults the storage provider, and keeps links', () => {
    const [p] = toPhotos([photo('a', null, '2026-01-01T00:00:00Z', { photo_links: [{ id: 'l1', destination_id: 'd1' }] })])
    expect(p).toMatchObject({ id: 'a', userId: 'u1', originalExt: 'jpg', storageProvider: 'supabase', driveFileId: null, links: [{ id: 'l1', destinationId: 'd1' }] })
  })

  it("doesn't reorder the rows it was given", () => {
    const rows = [photo('b', null, '2026-01-01T00:00:00Z'), photo('a', '2026-05-01T00:00:00Z', '2026-01-01T00:00:00Z')]
    toPhotos(rows)
    expect(rows.map((r) => r.id)).toEqual(['b', 'a'])
  })
})

describe('toMemories', () => {
  const memory = (id: string, memory_date: string | null, created_at: string) => ({
    id, title: id, body: null, memory_date, destination_id: null, created_at, memory_photos: [{ photo_id: `${id}-p` }],
  })

  it('orders by the memory date, or the day it was written, newest first', () => {
    const out = toMemories([
      memory('trip-2024', '2024-10-02', '2026-12-28T10:00:00Z'),
      memory('written-today', null, '2026-12-30T09:00:00Z'),
      memory('trip-2025', '2025-06-01', '2026-12-01T10:00:00Z'),
    ])
    expect(out.map((m) => m.id)).toEqual(['written-today', 'trip-2025', 'trip-2024'])
    expect(out[0].photoIds).toEqual(['written-today-p'])
  })
})

describe('photoChanges', () => {
  it('links only new photos and unlinks only removed ones', () => {
    expect(photoChanges(['a', 'b', 'c'], ['b', 'c', 'd'])).toEqual({ added: ['d'], removed: ['a'] })
    expect(photoChanges(['a'], ['a'])).toEqual({ added: [], removed: [] })
    expect(photoChanges([], ['a'])).toEqual({ added: ['a'], removed: [] })
  })
})
