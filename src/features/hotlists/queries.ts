import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { LinkedDestination } from '../../domain/progress'
import type { DestinationStatus } from '../../domain/types'
import { supabase } from '../../lib/supabase'
import { fetchAll } from '../../lib/fetchAll'
import { CATALOG_SELECT } from '../../../api/catalog'

export interface CatalogPlace {
  id: string
  slug: string
  name: string
  alternateNames: string[]
  city: string | null // town or village from OpenStreetMap; null before migration 36 or where none was found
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

type CatalogRow = {
  id: string
  slug: string
  name: string
  description: string | null
  source_reference: string
  kind?: 'sacred' | 'other'
  collection_places: { position: number; places: Record<string, unknown> }[]
}

const toPlace = (p: Record<string, unknown>): CatalogPlace => ({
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

// One cached query feeds both hooks; system data that changes only with a migration.
const catalogQuery = { queryKey: ['hot-lists'], queryFn: fetchCatalog, staleTime: Infinity }

export function useHotLists() {
  return useQuery({
    ...catalogQuery,
    select: (rows): HotList[] =>
      rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        description: r.description,
        source: r.source_reference,
        kind: r.kind ?? 'sacred',
        placeIds: r.collection_places.map((cp) => ({ id: cp.places.id as string })),
      })),
  })
}

export function useCatalogLists() {
  return useQuery({
    ...catalogQuery,
    select: (rows) =>
      rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        kind: (r.kind ?? 'sacred') as 'sacred' | 'other',
        places: [...r.collection_places].sort((a, b) => a.position - b.position).map((cp) => toPlace(cp.places)),
      })),
  })
}

export function useHotList(slug: string) {
  return useQuery({
    ...catalogQuery,
    select: (rows) => {
      const r = rows.find((x) => x.slug === slug)
      if (!r) return null
      const places = [...r.collection_places].sort((a, b) => a.position - b.position).map((cp) => toPlace(cp.places))
      return { id: r.id, name: r.name, description: r.description, source: r.source_reference, places }
    },
  })
}

export function useLinkedDestinations() {
  return useQuery({
    queryKey: ['destinations', 'linked'],
    queryFn: async (): Promise<LinkedDestination[]> => {
      const data = await fetchAll('destination_status', 'id, name, lat, lon, status, place_id', 'id') // paged past 1,000 rows
      return data.map((r) => ({
        id: r.id as string,
        name: r.name as string,
        lat: r.lat as number,
        lon: r.lon as number,
        placeId: r.place_id as string | null,
        status: r.status as DestinationStatus,
      }))
    },
  })
}

export function useFollows() {
  return useQuery({
    queryKey: ['collection-follows'],
    queryFn: async (): Promise<Set<string>> => {
      const { data, error } = await supabase.from('collection_follows').select('collection_id')
      if (error) throw error
      return new Set(data.map((r) => r.collection_id as string))
    },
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

export function useAddCatalogPlace() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ placeId, status, date }: { placeId: string; status: 'visited' | 'wishlist'; date: string | null }) => {
      const { error } = await supabase.rpc('add_catalog_place', { p_place_id: placeId, p_status: status, p_visit_date: date })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['destinations'] }),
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

// Until migration 0010 is pushed, the alternatives column and site_choices table don't exist. Treat only that as
// "no alternatives / no choices" so Hot Lists keeps working; any other error still surfaces.
const notMigratedYet = (e: { code?: string }) => e.code === 'PGRST205' || e.code === '42703'

export type Alternative = CatalogPlace & { alternativeOf: string }

/** Alternative locations for contested sites (system data, changes only with a migration). */
export function useAlternatives() {
  return useQuery({
    queryKey: ['hot-lists', 'alternatives'],
    staleTime: Infinity,
    queryFn: async (): Promise<Alternative[]> => {
      const { data, error } = await supabase.from('places').select('*').not('alternative_of', 'is', null).order('name')
      if (error) {
        if (notMigratedYet(error)) return []
        throw error
      }
      return data.map((p) => ({ ...toPlace(p), alternativeOf: p.alternative_of as string }))
    },
  })
}

/** The user's choices for contested sites: listed place id → chosen place id. */
export function useSiteChoices() {
  return useQuery({
    queryKey: ['site-choices'],
    queryFn: async () => {
      const { data, error } = await supabase.from('site_choices').select('place_id, chosen_id')
      if (error) {
        if (notMigratedYet(error)) return new Map<string, string>()
        throw error
      }
      return new Map(data.map((r) => [r.place_id as string, r.chosen_id as string]))
    },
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
export function useCatalogPlaces() {
  return useQuery({
    ...catalogQuery,
    select: (rows) => {
      const byId = new Map<string, CatalogPlace & { lists: string[] }>()
      for (const r of rows)
        for (const cp of r.collection_places) {
          const p = byId.get(cp.places.id as string) ?? { ...toPlace(cp.places), lists: [] }
          p.lists.push(r.name)
          byId.set(p.id, p)
        }
      return [...byId.values()]
    },
  })
}
