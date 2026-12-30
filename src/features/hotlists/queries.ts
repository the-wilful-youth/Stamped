import { useContext, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { SessionContext } from '../../app/session'
import { useToast } from '../../app/toastContext'
import type { LinkedDestination } from '../../domain/progress'
import type { DestinationStatus } from '../../domain/types'
import { supabase } from '../../lib/supabase'
import { fetchAll } from '../../lib/fetchAll'
import { reportError } from '../../lib/errorReport'
import { isOfflineError, withOfflineCopy } from '../../lib/offlineCache'
import { enqueue, useQueuedVisits, type QueuedVisit } from './visitQueue'
import { CATALOG_SELECT } from '../../../api/catalog'

export interface CatalogPlace {
  id: string
  slug: string
  name: string
  alternateNames: string[]
  city: string | null // town or village from OpenStreetMap; null where none was found
  region: string | null
  countryCode: string
  lat: number
  lon: number
  verification: 'verified' | 'contested' | 'unverified'
  source: string
  notes: string | null
}

export interface HotList {
  id: string
  slug: string
  name: string
  description: string | null
  source: string
  kind: 'sacred' | 'other'
  placeIds: { id: string }[]
}

export type CatalogRow = {
  id: string
  slug: string
  name: string
  description: string | null
  source_reference: string
  kind?: 'sacred' | 'other'
  collection_places: { position: number; places: Record<string, unknown> }[]
}

export const toPlace = (p: Record<string, unknown>): CatalogPlace => ({
  id: p.id as string,
  slug: p.slug as string,
  name: p.name as string,
  alternateNames: p.alternate_names as string[],
  city: (p.city as string | null | undefined) ?? null,
  region: p.region as string | null,
  countryCode: p.country_code as string,
  lat: p.lat as number,
  lon: p.lon as number,
  verification: p.verification_status as CatalogPlace['verification'],
  source: p.source_reference as string,
  notes: p.notes as string | null,
})

/** The whole catalogue in one request: from the CDN-cached /api/catalog in production, else straight from Supabase. */
async function fetchCatalog(): Promise<CatalogRow[]> {
  if (!import.meta.env.DEV) {
    try {
      const res = await fetch('/api/catalog')
      if (res.ok) return (await res.json()) as CatalogRow[]
    } catch {
      // fall through: the direct query below still works for signed-in users
    }
  }
  const { data, error } = await supabase.from('collections').select(CATALOG_SELECT).order('sort')
  if (error) throw error
  return data as unknown as CatalogRow[]
}

// Read directly (not useSession) so a caller outside AuthGate just skips the offline copies.
const useUserId = () => useContext(SessionContext)?.user.id
// Run even when the browser reports offline, so the offline copy gets its chance; don't retry a missing connection.
const offline = { networkMode: 'always' as const, retry: (n: number, e: unknown) => n < 3 && !isOfflineError(e) }

// One cached query feeds every catalogue hook; system data that changes only with a migration.
const catalogQuery = (userId: string | undefined) => ({ queryKey: ['hot-lists'], queryFn: () => withOfflineCopy('hot-lists', userId, fetchCatalog), staleTime: Infinity, ...offline })

export const selectHotLists = (rows: CatalogRow[]): HotList[] =>
  rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    source: r.source_reference,
    kind: r.kind ?? 'sacred',
    placeIds: r.collection_places.map((cp) => ({ id: cp.places.id as string })),
  }))

/** Each list with its sites in list order (`position`), not the order the rows arrived in. */
export const selectCatalogLists = (rows: CatalogRow[]) =>
  rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    kind: (r.kind ?? 'sacred') as 'sacred' | 'other',
    places: [...r.collection_places].sort((a, b) => a.position - b.position).map((cp) => toPlace(cp.places)),
  }))

export const selectHotList = (rows: CatalogRow[], slug: string) => {
  const r = rows.find((x) => x.slug === slug)
  if (!r) return null
  const places = [...r.collection_places].sort((a, b) => a.position - b.position).map((cp) => toPlace(cp.places))
  return { id: r.id, name: r.name, description: r.description, source: r.source_reference, places }
}

export function useHotLists() {
  return useQuery({ ...catalogQuery(useUserId()), select: selectHotLists })
}

export function useCatalogLists() {
  return useQuery({ ...catalogQuery(useUserId()), select: selectCatalogLists })
}

export function useHotList(slug: string) {
  return useQuery({ ...catalogQuery(useUserId()), select: (rows) => selectHotList(rows, slug) })
}

/** Your places linked to catalogue sites, plus visits queued offline (listed last, so they count over an older status). */
export function useLinkedDestinations() {
  const userId = useUserId()
  const queued = useQueuedVisits(userId)
  const q = useQuery({
    queryKey: ['destinations', 'linked'],
    ...offline,
    queryFn: () =>
      withOfflineCopy('linked', userId, async (): Promise<LinkedDestination[]> => {
        const data = await fetchAll('destination_status', 'id, name, lat, lon, status, place_id', 'id') // paged past 1,000 rows
        return data.map((r) => ({
          id: r.id as string,
          name: r.name as string,
          lat: r.lat as number,
          lon: r.lon as number,
          placeId: r.place_id as string | null,
          status: r.status as DestinationStatus,
        }))
      }),
  })
  const data = useMemo(() => (q.data ? withQueued(q.data, queued) : q.data), [q.data, queued])
  return { ...q, data }
}

/** Visits queued offline join the user's places last, so listProgress counts them over any older status for that site. */
export function withQueued(linked: LinkedDestination[], queued: QueuedVisit[]): LinkedDestination[] {
  if (!queued.length) return linked
  return [...linked, ...queued.map((v): LinkedDestination => ({ id: `queued:${v.id}`, name: v.name, lat: v.lat, lon: v.lon, placeId: v.placeId, status: v.status }))]
}

export function useFollows() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['collection-follows'],
    ...offline,
    queryFn: () =>
      withOfflineCopy('follows', userId, async (): Promise<Set<string>> => {
        const { data, error } = await supabase.from('collection_follows').select('collection_id')
        if (error) throw error
        return new Set(data.map((r) => r.collection_id as string))
      }),
  })
}

export function useToggleFollow() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ collectionId, follow }: { collectionId: string; follow: boolean }) => {
      const { error } = follow
        ? await supabase.from('collection_follows').insert({ collection_id: collectionId })
        : await supabase.from('collection_follows').delete().eq('collection_id', collectionId)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['collection-follows'] }),
  })
}

export type CatalogPlaceWrite = { placeId: string; status: 'visited' | 'wishlist'; date: string | null; place?: { name: string; lat: number; lon: number } }

/**
 * Sends a visit or wish; with no connection, and when the site's details are known, saves it on this device instead.
 * A server refusal (or no details to queue with, or no user) still throws, so the caller shows it.
 */
export async function recordCatalogPlace(
  v: CatalogPlaceWrite,
  userId: string | undefined,
  send: (v: CatalogPlaceWrite) => Promise<void>,
  queue: (userId: string, v: Omit<QueuedVisit, 'id' | 'queuedAt'>) => Promise<void>,
): Promise<'saved' | 'queued'> {
  try {
    await send(v)
    return 'saved'
  } catch (err) {
    if (!userId || !v.place || !isOfflineError(err)) throw err
    await queue(userId, { placeId: v.placeId, status: v.status, date: v.date, ...v.place })
    return 'queued'
  }
}

/** Sends one catalogue visit or wish; also how queued offline visits are sent. */
export async function sendCatalogPlace(v: Pick<QueuedVisit, 'placeId' | 'status' | 'date'>) {
  const { error } = await supabase.rpc('add_catalog_place', { p_place_id: v.placeId, p_status: v.status, p_visit_date: v.date })
  if (error) throw error
  await followListsOf(v.placeId)
}

/**
 * Follows every Hot List a site is on, so those lists show under My lists once you save one of its sites.
 * Runs after the save and never throws: a failure here must not make the caller retry (and duplicate) the visit.
 */
export async function followListsOf(placeId: string) {
  try {
    const { data, error } = await supabase.from('collection_places').select('collection_id').eq('place_id', placeId)
    if (error) throw error
    if (!data.length) return
    const rows = data.map((r) => ({ collection_id: r.collection_id as string }))
    const { error: followError } = await supabase.from('collection_follows').upsert(rows, { onConflict: 'user_id,collection_id', ignoreDuplicates: true })
    if (followError) throw followError
  } catch (err) {
    void reportError('rejection', err)
  }
}

/**
 * Records a catalogue visit or wish. With no connection, and when the caller passes the site's `place` details,
 * it's saved on this device instead and resolves to 'queued'; OfflineSync sends it later.
 */
export function useAddCatalogPlace() {
  const qc = useQueryClient()
  const userId = useUserId()
  const toast = useToast()
  return useMutation({
    networkMode: 'always', // never pause offline: the mutation itself decides to queue
    mutationFn: (v: CatalogPlaceWrite) => recordCatalogPlace(v, userId, sendCatalogPlace, enqueue),
    // Here, not in a caller's mutate() callback: a queued visit moves its row at once, unmounting that caller first.
    onSuccess: (r) => {
      if (r === 'saved') return Promise.all([qc.invalidateQueries({ queryKey: ['destinations'] }), qc.invalidateQueries({ queryKey: ['collection-follows'] })])
      toast({ text: "You're offline. Saved on this device; it'll sync when you're back online." })
    },
  })
}

export function useLinkDestination() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ destinationId, placeId }: { destinationId: string; placeId: string }) => {
      const { error } = await supabase.rpc('link_destination_to_place', { p_destination_id: destinationId, p_place_id: placeId })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['destinations'] }),
  })
}

export type Alternative = CatalogPlace & { alternativeOf: string }

/** Alternative locations for contested sites (system data, changes only with a migration). */
export function useAlternatives() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['hot-lists', 'alternatives'],
    staleTime: Infinity,
    ...offline,
    queryFn: () =>
      withOfflineCopy('alternatives', userId, async (): Promise<Alternative[]> => {
        const { data, error } = await supabase.from('places').select('*').not('alternative_of', 'is', null).order('name')
        if (error) throw error
        return data.map((p) => ({ ...toPlace(p), alternativeOf: p.alternative_of as string }))
      }),
  })
}

/** The user's choices for contested sites: listed place id → chosen place id. */
export function useSiteChoices() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['site-choices'],
    ...offline,
    queryFn: () =>
      withOfflineCopy('site-choices', userId, async () => {
        const { data, error } = await supabase.from('site_choices').select('place_id, chosen_id')
        if (error) throw error
        return new Map(data.map((r) => [r.place_id as string, r.chosen_id as string]))
      }),
  })
}

/** Picks which location counts for a contested site; picking the listed site itself clears the choice. */
export function useChooseSite() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ placeId, chosenId }: { placeId: string; chosenId: string }) => {
      const { error } =
        chosenId === placeId
          ? await supabase.from('site_choices').delete().eq('place_id', placeId)
          : await supabase.from('site_choices').upsert({ place_id: placeId, chosen_id: chosenId }, { onConflict: 'user_id,place_id' })
      if (error) throw error
    },
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['site-choices'] }), qc.invalidateQueries({ queryKey: ['stats'] })]),
  })
}

/** Every listed site once (deduplicated across lists), with the names of the lists it belongs to. */
export function selectCatalogPlaces(rows: CatalogRow[]) {
  const byId = new Map<string, CatalogPlace & { lists: string[] }>()
  for (const r of rows)
    for (const cp of r.collection_places) {
      const p = byId.get(cp.places.id as string) ?? { ...toPlace(cp.places), lists: [] }
      p.lists.push(r.name)
      byId.set(p.id, p)
    }
  return [...byId.values()]
}

export function useCatalogPlaces() {
  return useQuery({ ...catalogQuery(useUserId()), select: selectCatalogPlaces })
}
