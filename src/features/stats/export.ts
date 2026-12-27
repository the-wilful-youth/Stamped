import { supabase } from '../../lib/supabase'
import { zip, type ZipEntry } from '../../lib/zip'
import { toCsv } from './csv'
import { fetchAll } from '../../lib/fetchAll'

type Row = Record<string, unknown>
const USER_TABLES = ['profiles', 'destinations', 'visits', 'wishlist_entries', 'trips', 'trip_destinations', 'photos', 'photo_links', 'memories', 'memory_photos', 'collection_follows']
// Stable paging order per table: its id, or its primary key (RLS already limits rows to one user).
const ORDER_BY: Record<string, string[]> = { profiles: ['user_id'], memory_photos: ['memory_id', 'photo_id'], collection_follows: ['collection_id'] }
const CSV_TABLES = ['destinations', 'visits', 'wishlist_entries', 'trips', 'trip_destinations', 'photos', 'memories']
/**
 * destinations.csv gains a status column so the file re-imports faithfully (Settings → Import places accepts
 * visited | wishlist). Visited = has a visit; otherwise wishlist (a place only on a planned trip comes back as wishlist).
 */
export function withStatus(tables: Record<string, Record<string, unknown>[]>): Record<string, unknown>[] {
  const visited = new Set(tables.visits.map((v) => v.destination_id))
  return tables.destinations.map((d) => ({ ...d, status: visited.has(d.id) ? 'visited' : 'wishlist' }))
}

export const LARGE_EXPORT_BYTES = 500 * 1024 ** 2

export interface ExportData {
  tables: Record<string, Row[]>
  collections: Row[]
  photoBytes: number
}

/** All of the caller's rows (RLS scopes every table to them) plus the lists they follow, with their sites. */
export async function loadExportData(signal: AbortSignal): Promise<ExportData> {
  const tables = Object.fromEntries(await Promise.all(USER_TABLES.map(async (t) => [t, await fetchAll(t, '*', ORDER_BY[t] ?? 'id', signal)] as const)))
  const ids = tables.collection_follows.map((f) => f.collection_id as string)
  let collections: Row[] = []
  if (ids.length) {
    const { data, error } = await supabase.from('collections').select('*, collection_places(position, places(*))').in('id', ids).abortSignal(signal)
    if (error) throw error
    collections = data
  }
  const photoBytes = tables.photos.reduce((n, p) => n + Number(p.size_bytes ?? 0), 0)
  return { tables, collections, photoBytes }
}

export async function buildExportZip(userId: string, d: ExportData, signal: AbortSignal, progress: (msg: string) => void): Promise<Blob> {
  const entries: ZipEntry[] = []
  const failures: { photo_id: string; path: string; error: string }[] = []
  const photos = d.tables.photos
  for (const [i, p] of photos.entries()) {
    signal.throwIfAborted()
    progress(`Fetching photos ${i + 1} of ${photos.length}`)
    const file = `${p.id}/original.${p.original_ext}`
    const path = `${userId}/${file}`
    try {
      const { data, error } = await supabase.storage.from('photos').createSignedUrl(path, 600)
      if (error) throw error
      const res = await fetch(data.signedUrl, { signal })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      entries.push({ name: `photos/${file}`, data: new Uint8Array(await res.arrayBuffer()) })
    } catch (e) {
      if (signal.aborted) throw e
      failures.push({ photo_id: p.id as string, path, error: e instanceof Error ? e.message : String(e) })
    }
  }
  progress('Building the ZIP')
  const manifest = {
    app: 'Stamped',
    exported_at: new Date().toISOString(),
    row_counts: Object.fromEntries(Object.entries(d.tables).map(([t, rows]) => [t, rows.length])),
    followed_collections: d.collections.length,
    photos: { total: photos.length, included: photos.length - failures.length, failures },
  }
  return zip([
    { name: 'manifest.json', data: JSON.stringify(manifest, null, 2) },
    { name: 'data.json', data: JSON.stringify({ ...d.tables, followed_collections: d.collections }, null, 2) },
    ...CSV_TABLES.map((t) => ({ name: `csv/${t}.csv`, data: toCsv(t === 'destinations' ? withStatus(d.tables) : d.tables[t]) })),
    ...entries,
  ])
}
