import { useSyncExternalStore } from 'react'
import type { MapDestination } from '../domain/types'

/** The minimal key-value surface; IndexedDB in the app, a Map in tests. */
export interface KV {
  get(key: string): Promise<unknown>
  set(key: string, value: unknown): Promise<void>
  clear(): Promise<void>
}

interface Entry {
  savedAt: number
  places: MapDestination[]
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

/** One IndexedDB database as a KV, or a no-op where it's missing or blocked (some private modes): every failure reads as "nothing stored". */
function idbStore(name: string): KV {
  let db: Promise<IDBDatabase> | null = null
  const open = () => {
    if (!db) {
      const r = indexedDB.open(name, 1)
      r.onupgradeneeded = () => r.result.createObjectStore('kv')
      db = req(r)
      db.catch(() => (db = null))
    }
    return db
  }
  const tx = async <T,>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => req(run((await open()).transaction('kv', mode).objectStore('kv')))
  return {
    get: (k) => (typeof indexedDB === 'undefined' ? Promise.resolve(undefined) : tx('readonly', (s) => s.get(k)).catch(() => undefined)),
    set: (k, v) => (typeof indexedDB === 'undefined' ? Promise.resolve() : tx('readwrite', (s) => s.put(v, k)).then(() => undefined, () => undefined)),
    clear: () => (typeof indexedDB === 'undefined' ? Promise.resolve() : tx('readwrite', (s) => s.clear()).then(() => undefined, () => undefined)),
  }
}

/** Offline copies of fetched data; cleared on sign-out. */
export const idb: KV = idbStore('stamped-offline')
/** Visits recorded offline and not yet sent. Separate, so sign-out (which clears idb) never deletes them. */
export const queueDb: KV = idbStore('stamped-queue')

// Keyed by user id so a second person on a shared browser can never read the first one's places.
const key = (userId: string) => `places:${userId}`

// When the map is showing cached places, the time they were saved; null when showing live data.
let cachedAt: number | null = null
const listeners = new Set<() => void>()
function setCachedAt(v: number | null) {
  if (v === cachedAt) return
  cachedAt = v
  listeners.forEach((l) => l())
}

/** Saved-at time (ms) of the cached places on screen, or null when they're live. */
export function useOfflineStatus(): number | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => cachedAt,
  )
}

/** No connection: the browser says so, or the request never reached the server (postgrest-js reports that as "TypeError: ..."). */
export function isOfflineError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  if (err instanceof TypeError) return true
  const message = (err as { message?: unknown } | null)?.message
  return typeof message === 'string' && message.startsWith('TypeError')
}

/**
 * Runs the live fetch and caches its result. If it fails for lack of a connection and this user has a cache,
 * returns the cached places instead; any other failure (or no cache) still throws.
 */
export async function placesWithOfflineFallback(userId: string | undefined, fetchLive: () => Promise<MapDestination[]>, store: KV = idb): Promise<MapDestination[]> {
  try {
    const places = await fetchLive()
    setCachedAt(null)
    if (userId) void store.set(key(userId), { savedAt: Date.now(), places } satisfies Entry)
    return places
  } catch (err) {
    if (!userId || !isOfflineError(err)) throw err
    const entry = (await store.get(key(userId))) as Entry | undefined
    if (!entry) throw err
    setCachedAt(entry.savedAt)
    return entry.places
  }
}

/**
 * The same fallback for any query: caches the live result per user under `name`, and returns that copy only when
 * the live fetch fails for lack of a connection. Any other failure (or no copy) still throws.
 */
export async function withOfflineCopy<T>(name: string, userId: string | undefined, fetchLive: () => Promise<T>, store: KV = idb): Promise<T> {
  try {
    const value = await fetchLive()
    if (userId) void store.set(`${name}:${userId}`, value)
    return value
  } catch (err) {
    if (!userId || !isOfflineError(err)) throw err
    const saved = await store.get(`${name}:${userId}`)
    if (saved === undefined) throw err
    return saved as T
  }
}

/** Drops every offline copy (on sign-out). Queued visits live in queueDb and survive. */
export function clearOfflineCache(store: KV = idb): Promise<void> {
  setCachedAt(null)
  return store.clear()
}
