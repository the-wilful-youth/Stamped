import { describe, expect, it, vi } from 'vitest'

// A fake PostgREST table of `total` rows that records each request's ordering and range.
const calls: { order: string[]; from: number; to: number }[] = []
let total = 0
vi.mock('./supabase', () => ({
  supabase: {
    from: () => {
      const order: string[] = []
      const q = {
        select: () => q,
        order: (col: string) => (order.push(col), q),
        range: (from: number, to: number) => {
          calls.push({ order, from, to })
          const rows = Array.from({ length: Math.max(0, Math.min(to, total - 1) - from + 1) }, (_, i) => ({ id: from + i }))
          return Promise.resolve({ data: rows, error: null })
        },
      }
      return q
    },
  },
}))

const { fetchAll } = await import('./fetchAll')

describe('fetchAll', () => {
  it('returns every row past the 1,000-row cap, in order, with no repeats', async () => {
    total = 2005
    calls.length = 0
    const rows = await fetchAll('destination_status', 'id', 'id')
    expect(rows).toHaveLength(2005)
    expect(new Set(rows.map((r) => r.id)).size).toBe(2005)
    expect(calls.map((c) => [c.from, c.to])).toEqual([[0, 999], [1000, 1999], [2000, 2999]])
  })

  it('stops after one request when a page comes back short, and applies every order column', async () => {
    total = 3
    calls.length = 0
    expect(await fetchAll('memory_photos', '*', ['memory_id', 'photo_id'])).toHaveLength(3)
    expect(calls).toEqual([{ order: ['memory_id', 'photo_id'], from: 0, to: 999 }])
  })

  it('makes one extra request when the count is an exact multiple of the page size', async () => {
    total = 1000
    calls.length = 0
    expect(await fetchAll('visits', 'id', 'id')).toHaveLength(1000)
    expect(calls).toHaveLength(2)
  })
})
