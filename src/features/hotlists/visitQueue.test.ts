import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { KV } from '../../lib/offlineCache'
import { enqueue, flushQueue, resetQueueForTests, type QueuedVisit } from './visitQueue'

function memory(): KV & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>()
  return { data, get: async (k) => structuredClone(data.get(k)), set: async (k, v) => void data.set(k, structuredClone(v)), clear: async () => data.clear() }
}
const blocked: KV = { get: async () => undefined, set: async () => undefined, clear: async () => undefined } // what idb is in a blocked private mode
const visit = (placeId: string) => ({ placeId, status: 'visited' as const, date: null, name: placeId, lat: 30, lon: 79 })
const networkError = { message: 'TypeError: Failed to fetch', code: '' }
const stored = (s: ReturnType<typeof memory>, user = 'u') => ((s.data.get(`visits:${user}`) as QueuedVisit[]) ?? []).map((v) => [v.placeId, v.error ?? null])

beforeEach(() => {
  resetQueueForTests()
  vi.stubGlobal('navigator', { onLine: true })
})
afterEach(() => vi.unstubAllGlobals())

describe('visit queue', () => {
  it('persists visits per user and sends them in order', async () => {
    const s = memory()
    await enqueue('u', visit('kedarnath'), s)
    await enqueue('u', visit('tungnath'), s)
    expect(stored(s)).toEqual([['kedarnath', null], ['tungnath', null]])
    resetQueueForTests() // as after a reload: read back from the store
    const sent: string[] = []
    expect(await flushQueue('u', async (v) => void sent.push(v.placeId), s)).toBe(2)
    expect(sent).toEqual(['kedarnath', 'tungnath'])
    expect(stored(s)).toEqual([])
  })

  it('stops on a connection failure and keeps that visit and the rest', async () => {
    const s = memory()
    for (const p of ['a', 'b', 'c']) await enqueue('u', visit(p), s)
    const send = vi.fn(async (v: QueuedVisit) => {
      if (v.placeId === 'b') throw networkError
    })
    expect(await flushQueue('u', send, s)).toBe(1)
    expect(send).toHaveBeenCalledTimes(2)
    expect(stored(s)).toEqual([['b', null], ['c', null]])
  })

  it('keeps a visit the server refuses, with its error, and still sends the others', async () => {
    const s = memory()
    for (const p of ['a', 'b']) await enqueue('u', visit(p), s)
    await flushQueue('u', async (v) => {
      if (v.placeId === 'a') throw { message: 'place not found', code: 'P0001' }
    }, s)
    expect(stored(s)).toEqual([['a', 'place not found']])
  })

  it("refuses to queue when the device can't store it, instead of losing the visit silently", async () => {
    await expect(enqueue('u', visit('a'), blocked)).rejects.toThrow(/can't save visits offline/)
  })

  it("never sends one user's queue for another", async () => {
    const s = memory()
    await enqueue('alice', visit('a'), s)
    const send = vi.fn(async () => {})
    expect(await flushQueue('bob', send, s)).toBe(0)
    expect(send).not.toHaveBeenCalled()
    expect(stored(s, 'alice')).toEqual([['a', null]])
  })
})
