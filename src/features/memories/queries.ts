import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DatePrecision } from '../../domain/dates'
import { clearDriveToken, saveDriveToken } from '../../lib/gdrive'
import { supabase } from '../../lib/supabase'
import { fetchAll } from '../../lib/fetchAll'

export interface PhotoLink {
  id: string
  destinationId: string | null
}

export interface Photo {
  id: string
  userId: string
  originalName: string | null
  originalExt: string
  width: number | null
  height: number | null
  takenAt: string | null
  lat: number | null
  lon: number | null
  caption: string | null
  favourite: boolean
  storageProvider: 'supabase' | 'gdrive'
  driveFileId: string | null
  links: PhotoLink[]
}

export type PhotoFile = 'original' | '400' | '1600'

/** Storage path; the first segment must be the owner's id (bucket policy). */
export const photoPath = (p: Pick<Photo, 'userId' | 'id' | 'originalExt'>, f: PhotoFile) =>
  `${p.userId}/${p.id}/${f === 'original' ? `original.${p.originalExt}` : `${f}.webp`}`

const BUCKET = 'photos'
export const bucket = () => supabase.storage.from(BUCKET)

/** All photos, newest taken first (undated last). Place pages filter this same list, so every view shares one cache. */
export interface PhotoRow {
  id: string
  user_id: string
  original_name: string | null
  original_ext: string
  width: number | null
  height: number | null
  taken_at: string | null
  created_at: string
  lat: number | null
  lon: number | null
  caption: string | null
  favourite: boolean
  storage_provider?: 'supabase' | 'gdrive'
  drive_file_id?: string | null
  photo_links: { id: string; destination_id: string | null }[]
}

export function usePhotos() {
  return useQuery({
    queryKey: ['photos'],
    queryFn: async (): Promise<Photo[]> => {
      // Paged past PostgREST's 1,000-row cap by id, then put back in display order.
      const rows = await fetchAll('photos', 'id, user_id, original_name, original_ext, width, height, taken_at, created_at, lat, lon, caption, favourite, storage_provider, drive_file_id, photo_links(id, destination_id)', 'id')
      return toPhotos(rows as unknown as PhotoRow[])
    },
  })
}

/** Newest taken first, undated last, then newest uploaded. */
export function toPhotos(rows: PhotoRow[]): Photo[] {
  return [...rows]
    .sort((a, b) => (b.taken_at ?? '').localeCompare(a.taken_at ?? '') || b.created_at.localeCompare(a.created_at))
    .map((r) => ({
      id: r.id,
      userId: r.user_id,
      originalName: r.original_name,
      originalExt: r.original_ext,
      width: r.width,
      height: r.height,
      takenAt: r.taken_at,
      lat: r.lat,
      lon: r.lon,
      caption: r.caption,
      favourite: r.favourite,
      storageProvider: r.storage_provider ?? 'supabase',
      driveFileId: r.drive_file_id ?? null,
      links: r.photo_links.map((l) => ({ id: l.id, destinationId: l.destination_id })),
    }))
}

// Per-path cache, so adding one photo doesn't re-sign (and reload) every thumbnail on screen.
const signed = new Map<string, { url: string | null; until: number }>()
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') {
    signed.clear()
    clearDriveToken()
  } else if (session?.provider_token) {
    saveDriveToken(session.provider_token)
  }
})

/** Signed URLs (1 h) for many paths, in batches. A path with no object (e.g. HEIC without previews) maps to null. */
export function useSignedUrls(paths: string[]) {
  return useQuery({
    queryKey: ['signed', paths],
    enabled: paths.length > 0,
    staleTime: 50 * 60 * 1000, // refresh before the hour runs out
    queryFn: async () => {
      const now = Date.now()
      const missing = paths.filter((p) => (signed.get(p)?.until ?? 0) <= now)
      for (let i = 0; i < missing.length; i += 100) {
        const { data, error } = await bucket().createSignedUrls(missing.slice(i, i + 100), 3600)
        if (error) throw error
        for (const d of data) if (d.path) signed.set(d.path, { url: d.error ? null : d.signedUrl, until: now + 50 * 60 * 1000 })
      }
      return new Map(paths.map((p) => [p, signed.get(p)?.url ?? null]))
    },
  })
}

function usePhotoWrite<V>(write: (vars: V) => PromiseLike<{ error: unknown } | void>, keys: string[][] = [['photos']]) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: V) => {
      const res = await write(vars)
      if (res && res.error) throw res.error
    },
    onSuccess: () => Promise.all(keys.map((queryKey) => qc.invalidateQueries({ queryKey }))),
  })
}

export const useUpdatePhoto = () =>
  usePhotoWrite(({ id, ...patch }: { id: string; caption?: string | null; favourite?: boolean }) => supabase.from('photos').update(patch).eq('id', id))

/** source: 'exif_confirmed' when the user accepted a GPS suggestion, 'exif_auto' when the upload linked it without asking. */
export const useLinkPhoto = () =>
  usePhotoWrite(({ photoId, destinationId, source }: { photoId: string; destinationId: string; source: 'manual' | 'exif_confirmed' | 'exif_auto' }) =>
    supabase.from('photo_links').insert({ photo_id: photoId, destination_id: destinationId, source }),
  )

export const useUnlinkPhoto = () => usePhotoWrite((linkId: string) => supabase.from('photo_links').delete().eq('id', linkId))

/** Files first, then the row: if storage fails the row stays, so nothing is orphaned and the user can retry. */
export const useDeletePhoto = () =>
  usePhotoWrite(
    async (p: Photo) => {
      const { error } = await bucket().remove((['original', '400', '1600'] as const).map((f) => photoPath(p, f)))
      if (error) throw error
      return supabase.from('photos').delete().eq('id', p.id)
    },
    [['photos'], ['memories']],
  )

export interface Memory {
  id: string
  title: string | null
  body: string | null
  date: string | null // YYYY-MM-DD
  destinationId: string | null
  createdAt: string
  photoIds: string[]
}

/** Newest first: by memory date, or by when it was written if it has none. */
export function useMemories() {
  return useQuery({
    queryKey: ['memories'],
    queryFn: async (): Promise<Memory[]> => {
      const { data, error } = await supabase.from('memories').select('id, title, body, memory_date, destination_id, created_at, memory_photos(photo_id)')
      if (error) throw error
      return toMemories(data)
    },
  })
}

export type MemoryRow = { id: string; title: string | null; body: string | null; memory_date: string | null; destination_id: string | null; created_at: string; memory_photos: unknown }

/** Newest first by the memory's own date, or the day it was written when it has none. */
export function toMemories(rows: MemoryRow[]): Memory[] {
  const list = rows.map((r) => ({
    id: r.id,
    title: r.title,
    body: r.body,
    date: r.memory_date,
    destinationId: r.destination_id,
    createdAt: r.created_at,
    photoIds: (r.memory_photos as { photo_id: string }[]).map((m) => m.photo_id),
  }))
  const key = (m: Memory) => m.date ?? m.createdAt.slice(0, 10)
  return list.sort((a, b) => key(b).localeCompare(key(a)) || b.createdAt.localeCompare(a.createdAt))
}

/** Photos to link and unlink when a memory is saved: only what changed, so a failure midway never drops kept photos. */
export function photoChanges(previous: string[], next: string[]) {
  return { added: next.filter((id) => !previous.includes(id)), removed: previous.filter((id) => !next.includes(id)) }
}

export interface MemoryInput {
  id?: string
  title: string
  body: string
  date: string
  destinationId: string
  photoIds: string[]
  previousPhotoIds: string[]
}

export const useSaveMemory = () =>
  usePhotoWrite(
    async (m: MemoryInput) => {
      const row = { title: m.title.trim() || null, body: m.body.trim() || null, memory_date: m.date || null, destination_id: m.destinationId || null }
      const { data, error } = m.id
        ? await supabase.from('memories').update(row).eq('id', m.id).select('id').single()
        : await supabase.from('memories').insert(row).select('id').single()
      if (error) throw error
      const { added, removed } = photoChanges(m.previousPhotoIds, m.photoIds)
      if (removed.length) {
        const res = await supabase.from('memory_photos').delete().eq('memory_id', data.id).in('photo_id', removed)
        if (res.error) throw res.error
      }
      if (added.length) return supabase.from('memory_photos').insert(added.map((photo_id) => ({ memory_id: data.id, photo_id })))
    },
    [['memories']],
  )

export const useDeleteMemory = () => usePhotoWrite((id: string) => supabase.from('memories').delete().eq('id', id), [['memories']])

/** Every visit's dates, for matching dropped photos. Under ['destinations'] so every visit write refreshes it. */
export function useVisitDates() {
  return useQuery({
    queryKey: ['destinations', 'visit-dates'],
    queryFn: async ({ signal }) =>
      (await fetchAll('visits', 'destination_id, start_date, end_date, date_precision', 'id', signal)).map((r) => ({
        destinationId: r.destination_id as string,
        startDate: r.start_date as string | null,
        endDate: r.end_date as string | null,
        precision: r.date_precision as DatePrecision,
      })),
  })
}
