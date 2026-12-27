import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { LinkedDestination } from '../../domain/progress'
import type { DestinationStatus } from '../../domain/types'
import { supabase } from '../../lib/supabase'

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

export function useHotLists() {
  return useQuery({
    queryKey: ['hot-lists'],
    staleTime: Infinity, // system data, changes only with a migration
    queryFn: async (): Promise<HotList[]> => {
      const { data, error } = await supabase.from('collections').select('id, slug, name, description, source_reference, collection_places(place_id)').order('sort')
      if (error) throw error
      return data.map((r) => ({
        id: r.id as string,
        slug: r.slug as string,
        name: r.name as string,
        description: r.description as string | null,
        source: r.source_reference as string,
        placeIds: (r.collection_places as { place_id: string }[]).map((cp) => ({ id: cp.place_id })),
      }))
    },
  })
}

export function useHotList(slug: string) {
  return useQuery({
    queryKey: ['hot-lists', slug],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('collections')
        .select('id, slug, name, description, source_reference, collection_places(position, places(*))')
        .eq('slug', slug)
        .maybeSingle()
      if (error) throw error
      if (!data) return null
      const rows = data.collection_places as unknown as { position: number; places: Record<string, unknown> }[]
      const places: CatalogPlace[] = [...rows]
        .sort((a, b) => a.position - b.position)
        .map(({ places: p }) => ({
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
        }))
      return { id: data.id as string, name: data.name as string, description: data.description as string | null, source: data.source_reference as string, places }
    },
  })
}

/** The user's places with their catalogue link. Under ['destinations'] so every destination write refreshes it. */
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
