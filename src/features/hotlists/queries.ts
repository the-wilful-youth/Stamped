import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { LinkedDestination } from '../../domain/progress'
import type { DestinationStatus } from '../../domain/types'
import { supabase } from '../../lib/supabase'
import { CATALOG_SELECT } from '../../../api/catalog'

export interface CatalogPlace {
  id: string
  slug: string
  name: string
  alternateNames: string[]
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
  placeIds: { id: string }[]
}

type CatalogRow = {
  id: string
  slug: string
  name: string
  description: string | null
  source_reference: string
  collection_places: { position: number; places: Record<string, unknown> }[]
}

const toPlace = (p: Record<string, unknown>): CatalogPlace => ({
  id: p.id as string,
  slug: p.slug as string,
  name: p.name as string,
  alternateNames: p.alternate_names as string[],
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
        placeIds: r.collection_places.map((cp) => ({ id: cp.places.id as string })),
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
      const { data, error } = await supabase.from('destination_status').select('id, name, lat, lon, status, place_id')
      if (error) throw error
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
