import { useContext } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DatePrecision } from '../../domain/dates'
import type { DestinationStatus, MapDestination } from '../../domain/types'
import type { PlaceSuggestion } from '../../lib/geocode'
import { supabase } from '../../lib/supabase'
import { fetchAll } from '../../lib/fetchAll'
import { isOfflineError, placesWithOfflineFallback } from '../../lib/offlineCache'
import { SessionContext } from '../../app/session'
import { followListsOf } from '../hotlists/queries'

export function useDestinations() {
  // Read directly (not useSession) so a caller outside AuthGate just skips the offline cache.
  const userId = useContext(SessionContext)?.user.id
  return useQuery({
    queryKey: ['destinations'],
    // Run even when the browser reports offline, so the cached-places fallback below gets its chance.
    networkMode: 'always',
    retry: (failures, err) => failures < 3 && !isOfflineError(err),
    // Cached places only stand in when the live fetch fails for lack of a connection, so they never replace fresher data.
    queryFn: () => placesWithOfflineFallback(userId, async (): Promise<MapDestination[]> => {
      // Paged: a single request stops at 1,000 rows, which would silently drop places from the map.
      const data = await fetchAll('destination_status', 'id, name, region, country_code, lat, lon, status, sacred', 'id')
      return data.map((r) => ({
        id: r.id as string,
        name: r.name as string,
        region: r.region as string | null,
        countryCode: r.country_code as string,
        lat: r.lat as number,
        lon: r.lon as number,
        status: r.status as DestinationStatus,
        sacred: r.sacred as boolean,
      }))
    }),
  })
}

/** Saves a searched place as visited (with an optional day) or wishlisted, in one transaction. Resolves to its id. */
export function useAddPlace() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ place, status, date }: { place: PlaceSuggestion; status: 'visited' | 'wishlist'; date: string | null }) => {
      // A Hot List site: saved linked to it (reusing the user's place for it, if any), so it counts toward its lists.
      const { data, error } = place.catalogPlaceId
        ? await supabase.rpc('add_catalog_place', { p_place_id: place.catalogPlaceId, p_status: status, p_visit_date: date })
        : await supabase.rpc('add_place', {
        p_name: place.name,
        p_region: place.region,
        p_country_code: place.countryCode,
        p_lat: place.lat,
        p_lon: place.lon,
        p_osm_ref: place.osmRef,
        p_status: status,
        p_visit_date: date,
      })
      if (error) throw error
      if (place.catalogPlaceId) await followListsOf(place.catalogPlaceId)
      return data as string
    },
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['destinations'] }), qc.invalidateQueries({ queryKey: ['collection-follows'] })]),
  })
}

export interface Visit {
  id: string
  startDate: string | null
  precision: DatePrecision
}

/** One place's visits, newest first; undated ones last. */
export function useVisits(destinationId: string) {
  return useQuery({
    queryKey: ['visits', destinationId],
    queryFn: async (): Promise<Visit[]> => {
      const { data, error } = await supabase
        .from('visits')
        .select('id, start_date, date_precision')
        .eq('destination_id', destinationId)
        .order('start_date', { ascending: false, nullsFirst: false })
      if (error) throw error
      return data.map((r) => ({ id: r.id as string, startDate: r.start_date as string | null, precision: r.date_precision as DatePrecision }))
    },
  })
}

/** Runs a write, then refreshes the map and this place's visits (status is derived from visits). */
function useDestinationWrite<V>(write: (vars: V) => PromiseLike<{ error: unknown }>, destinationId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: V) => {
      const { error } = await write(vars)
      if (error) throw error
    },
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: ['destinations'] }), qc.invalidateQueries({ queryKey: ['visits', destinationId] })]),
  })
}

export const useAddVisit = (destinationId: string) =>
  useDestinationWrite(
    (date: string | null) =>
      supabase.from('visits').insert({ destination_id: destinationId, start_date: date, end_date: date, date_precision: date ? 'day' : 'unknown' }),
    destinationId,
  )

export const useDeleteVisit = (destinationId: string) =>
  useDestinationWrite((visitId: string) => supabase.from('visits').delete().eq('id', visitId), destinationId)

export const useRenameDestination = (destinationId: string) =>
  useDestinationWrite((name: string) => supabase.from('destinations').update({ name: name.trim() }).eq('id', destinationId), destinationId)

/** Soft delete: the row stays (with its visits) but leaves the map. */
export const useArchiveDestination = (destinationId: string) =>
  useDestinationWrite(() => supabase.from('destinations').update({ archived_at: new Date().toISOString() }).eq('id', destinationId), destinationId)
