import { afterEach, describe, expect, it, vi } from 'vitest'
import type { MapDestination } from '../domain/types'
import { clearOfflineCache, idb, isOfflineError, placesWithOfflineFallback, withOfflineCopy, type KV } from './offlineCache'

function memory(): KV & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>()
  return {
    data,
    get: async (k) => data.get(k),
    set: async (k, v) => void data.set(k, v),
    clear: async () => data.clear(),
  }
}

const place = (id: string): MapDestination => ({ id, name: id, region: null, countryCode: 'IN', lat: 0, lon: 0, status: 'visited', sacred: false })
const networkError = { message: 'TypeError: Failed to fetch', code: '' } // what postgrest-js returns with no connection
const serverError = { message: 'permission denied', code: '42501' }
const offline = (v: boolean) => vi.stubGlobal('navigator', { onLine: !v })

afterEach(() => vi.unstubAllGlobals())

describe('placesWithOfflineFallback', () => {
  it('caches per user, so another user on the same device never reads it', async () => {
    const store = memory()
    await placesWithOfflineFallback('alice', async () => [place('a')], store)
    offline(true)
    await expect(placesWithOfflineFallback('alice', () => Promise.reject(networkError), store)).resolves.toEqual([place('a')])
    await expect(placesWithOfflineFallback('bob', () => Promise.reject(networkError), store)).rejects.toBe(networkError)
  })

  it('offline with a cache returns the cached places', async () => {
    const store = memory()
    await placesWithOfflineFallback('u', async () => [place('a')], store)
    offline(true)
    await expect(placesWithOfflineFallback('u', () => Promise.reject(new Error('anything')), store)).resolves.toEqual([place('a')])
  })

  it('a network TypeError counts as offline even if the browser claims to be online', async () => {
    const store = memory()
    await placesWithOfflineFallback('u', async () => [place('a')], store)
    offline(false)
    await expect(placesWithOfflineFallback('u', () => Promise.reject(new TypeError('Failed to fetch')), store)).resolves.toEqual([place('a')])
  })

  it('offline without a cache still errors', async () => {
    offline(true)
    await expect(placesWithOfflineFallback('u', () => Promise.reject(networkError), memory())).rejects.toBe(networkError)
  })

  it('an online server error still errors, even with a cache', async () => {
    const store = memory()
    await placesWithOfflineFallback('u', async () => [place('a')], store)
    offline(false)
    await expect(placesWithOfflineFallback('u', () => Promise.reject(serverError), store)).rejects.toBe(serverError)
  })

  it('stores only the place list and a timestamp', async () => {
    const store = memory()
    await placesWithOfflineFallback('u', async () => [place('a')], store)
    expect(Object.keys(store.data.get('places:u') as object).sort()).toEqual(['places', 'savedAt'])
  })
})

it('clearOfflineCache empties the store (sign-out)', async () => {
  const store = memory()
  await placesWithOfflineFallback('u', async () => [place('a')], store)
  await clearOfflineCache(store)
  offline(true)
  await expect(placesWithOfflineFallback('u', () => Promise.reject(networkError), store)).rejects.toBe(networkError)
})

it('isOfflineError ignores ordinary errors while online', () => {
  offline(false)
  expect(isOfflineError(serverError)).toBe(false)
  expect(isOfflineError(networkError)).toBe(true)
})

it('the IndexedDB store does nothing where IndexedDB is missing', async () => {
  await expect(idb.set('k', 1)).resolves.toBeUndefined()
  await expect(idb.get('k')).resolves.toBeUndefined()
  await expect(idb.clear()).resolves.toBeUndefined()
})

describe('withOfflineCopy', () => {
  it('returns the saved copy per user only when offline, and keeps Sets and Maps intact', async () => {
    const store = memory()
    await withOfflineCopy('follows', 'alice', async () => new Set(['a']), store)
    offline(true)
    await expect(withOfflineCopy('follows', 'alice', () => Promise.reject(networkError), store)).resolves.toEqual(new Set(['a']))
    await expect(withOfflineCopy('follows', 'bob', () => Promise.reject(networkError), store)).rejects.toBe(networkError)
    await expect(withOfflineCopy('other', 'alice', () => Promise.reject(networkError), store)).rejects.toBe(networkError)
  })

  it('a server error still throws even with a copy saved', async () => {
    const store = memory()
    await withOfflineCopy('x', 'u', async () => [1], store)
    await expect(withOfflineCopy('x', 'u', () => Promise.reject(serverError), store)).rejects.toBe(serverError)
  })
})
