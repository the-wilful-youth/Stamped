import { useEffect, useSyncExternalStore } from 'react'
import { isOfflineError, queueDb, type KV } from '../../lib/offlineCache'

/** A Hot List site marked visited (or wanted) with no connection, waiting to be sent. */
export interface QueuedVisit {
  id: string
  placeId: string
  status: 'visited' | 'wishlist'
  date: string | null
  name: string // for showing it as on the map before it's sent
  lat: number
  lon: number
  queuedAt: number
  error?: string // the server refused it; kept (never dropped silently) and retried on the next sync
}

const key = (userId: string) => `visits:${userId}`
const EMPTY: QueuedVisit[] = []

// In-memory mirror of the signed-in user's queue, so every component sees the same list.
let state: { userId: string | null; items: QueuedVisit[] } = { userId: null, items: EMPTY }
const listeners = new Set<() => void>()
function set(userId: string, items: QueuedVisit[]) {
  state = { userId, items }
  listeners.forEach((l) => l())
}

async function load(userId: string, store: KV): Promise<QueuedVisit[]> {
  if (state.userId !== userId) set(userId, ((await store.get(key(userId))) as QueuedVisit[] | undefined) ?? EMPTY)
  return state.items
}

/**
 * Saves a visit on this device. Throws if the device couldn't store it (IndexedDB missing or blocked), so the
 * caller reports the original failure instead of pretending the visit is safe.
 */
export async function enqueue(userId: string, v: Omit<QueuedVisit, 'id' | 'queuedAt'>, store: KV = queueDb): Promise<void> {
  const items = [...(await load(userId, store)), { ...v, id: crypto.randomUUID(), queuedAt: Date.now() }]
  await store.set(key(userId), items)
  const saved = (await store.get(key(userId))) as QueuedVisit[] | undefined
  if (saved?.length !== items.length) throw new Error("This device can't save visits offline (storage is blocked).")
  set(userId, items)
}

let flushing = false

/**
 * Sends queued visits in the order they were made. Sent ones leave the queue. A connection failure stops the
 * run and keeps the rest; a server refusal keeps that visit with its error and moves on. Returns how many were sent.
 * shortcut: if a request reached the server but its reply was lost, the retry adds a second visit for that day;
 * add an idempotency key to add_catalog_place if duplicates show up.
 */
export async function flushQueue(userId: string, send: (v: QueuedVisit) => Promise<void>, store: KV = queueDb): Promise<number> {
  if (flushing) return 0
  flushing = true
  try {
    const left: QueuedVisit[] = []
    const items = await load(userId, store)
    let sent = 0
    for (const [i, v] of items.entries()) {
      try {
        await send(v)
        sent++
      } catch (err) {
        if (isOfflineError(err)) {
          left.push(...items.slice(i))
          break
        }
        left.push({ ...v, error: (err as { message?: string }).message ?? String(err) })
      }
    }
    // Anything queued while this run was sending is kept too.
    const added = state.userId === userId ? state.items.filter((x) => !items.includes(x)) : []
    const next = [...left, ...added]
    await store.set(key(userId), next)
    set(userId, next.length ? next : EMPTY)
    return sent
  } finally {
    flushing = false
  }
}

/** The signed-in user's queued visits (empty when signed out). */
export function useQueuedVisits(userId: string | undefined): QueuedVisit[] {
  useEffect(() => {
    if (userId) void load(userId, queueDb)
  }, [userId])
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => (userId && state.userId === userId ? state.items : EMPTY),
  )
}

/** Test-only: forget the in-memory mirror. */
export function resetQueueForTests() {
  state = { userId: null, items: EMPTY }
}
