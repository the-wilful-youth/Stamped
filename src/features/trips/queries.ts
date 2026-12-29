import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DatePrecision } from '../../domain/dates'
import type { PlaceSuggestion } from '../../lib/geocode'
import { fetchAll } from '../../lib/fetchAll'
import { supabase } from '../../lib/supabase'

export type TripStatus = 'planned' | 'ongoing' | 'completed'
export const tripStatusLabel: Record<TripStatus, string> = { planned: 'Planned', ongoing: 'Ongoing', completed: 'Completed' }

export interface Trip {
  id: string
  name: string
  status: TripStatus
  startDate: string | null
  endDate: string | null
  notes: string | null
  stopCount: number
  route: string[] // stop names in trip order, for the card preview
}

export interface Place {
  id: string
  name: string
  region: string | null
  countryCode: string
  lat: number
  lon: number
}

export interface Stop {
  id: string
  position: number
  plannedDate: string | null // a plan only: never shown or saved as a visit date
  place: Place
}

/** A real visit. Its date comes from `visits`, never from a stop's planned date. */
export interface TripVisit {
  id: string
  startDate: string | null
  precision: DatePrecision
  tripId: string | null
  place: Place
}

type Row = Record<string, unknown>
const toPlace = (d: Row): Place => ({
  id: d.id as string,
  name: d.name as string,
  region: d.region as string | null,
  countryCode: d.country_code as string,
  lat: d.lat as number,
  lon: d.lon as number,
})
/** A trip row with its stops: stop count and route in stop order, skipping a stop whose place is gone. */
export const toTrip = (r: Row): Trip => ({
  id: r.id as string,
  name: r.name as string,
  status: r.status as TripStatus,
  startDate: r.start_date as string | null,
  endDate: r.end_date as string | null,
  notes: r.notes as string | null,
  ...(() => {
    const stops = [...((r.trip_destinations as { position: number; destinations: { name: string } | null }[] | undefined) ?? [])].sort((a, b) => a.position - b.position)
    return { stopCount: stops.length, route: stops.flatMap((s) => (s.destinations ? [s.destinations.name] : [])) }
  })(),
})
export const toVisit = (r: Row): TripVisit => ({
  id: r.id as string,
  startDate: r.start_date as string | null,
  precision: r.date_precision as DatePrecision,
  tripId: r.trip_id as string | null,
  place: toPlace(r.destinations as Row),
})
const TRIP_COLS = 'id, name, status, start_date, end_date, notes, trip_destinations(position, destinations(name))'
const PLACE_COLS = 'id, name, region, country_code, lat, lon'
const VISIT_COLS = `id, start_date, date_precision, trip_id, destinations!inner(${PLACE_COLS})`

export function useTrips() {
  return useQuery({
    queryKey: ['trips'],
    queryFn: async ({ signal }) => {
      // Paged by id (unique, so pages never overlap), then shown undated first, then newest start, then newest created.
      const rows = await fetchAll('trips', `${TRIP_COLS}, created_at`, 'id', signal, (q) => q.is('archived_at', null))
      const key = (r: Row) => [(r.start_date as string | null) ?? '\uffff', r.created_at as string] as const
      return rows.sort((a, b) => key(b)[0].localeCompare(key(a)[0]) || key(b)[1].localeCompare(key(a)[1])).map(toTrip)
    },
  })
}

export function useTrip(id: string) {
  return useQuery({
    queryKey: ['trips', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('trips').select(TRIP_COLS).eq('id', id).is('archived_at', null).maybeSingle()
      if (error) throw error
      return data && toTrip(data)
    },
  })
}

export function useStops(tripId: string) {
  return useQuery({
    queryKey: ['trips', tripId, 'stops'],
    queryFn: async (): Promise<Stop[]> => {
      const { data, error } = await supabase
        .from('trip_destinations')
        .select(`id, position, planned_date, destinations(${PLACE_COLS})`)
        .eq('trip_id', tripId)
        .order('position')
        .order('id')
      if (error) throw error
      return data.map((r: Row) => ({ id: r.id as string, position: r.position as number, plannedDate: r.planned_date as string | null, place: toPlace(r.destinations as Row) }))
    },
  })
}

/** All visits (of places still on the map), for the timeline; or only those of some places, for a trip. */
export function useVisitsOf(destinationIds?: string[]) {
  return useQuery({
    queryKey: ['timeline', destinationIds ?? 'all'],
    enabled: !destinationIds || destinationIds.length > 0,
    queryFn: async ({ signal }) => {
      const rows = await fetchAll('visits', VISIT_COLS, 'id', signal, (q) => {
        q = q.is('destinations.archived_at', null)
        return destinationIds ? q.in('destination_id', destinationIds) : q
      })
      return rows.map(toVisit)
    },
  })
}

/** Every trip write can flip a place to or from 'planned', so the map, lists and visits all refresh. */
function useTripWrite<V>(write: (vars: V) => PromiseLike<{ error: unknown }>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: V) => {
      const { error } = await write(vars)
      if (error) throw error
    },
    onSettled: () => Promise.all(['destinations', 'trips', 'timeline', 'visits'].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  })
}

export interface TripFields {
  name: string
  status: TripStatus
  startDate: string | null
  endDate: string | null
  notes?: string | null
}
const tripRow = (f: TripFields) => ({ name: f.name.trim(), status: f.status, start_date: f.startDate, end_date: f.endDate, notes: f.notes?.trim() || null })

export function useCreateTrip() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (f: TripFields) => {
      const { data, error } = await supabase.from('trips').insert(tripRow(f)).select('id').single()
      if (error) throw error
      return data.id as string
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['trips'] }), // a new trip has no stops, so no place changes status
  })
}

export const useUpdateTrip = (id: string) => useTripWrite((f: TripFields) => supabase.from('trips').update(tripRow(f)).eq('id', id))

export const useArchiveTrip = () => useTripWrite((id: string) => supabase.from('trips').update({ archived_at: new Date().toISOString() }).eq('id', id))

export const useAddStop = (tripId: string) =>
  useTripWrite(({ destinationId, position }: { destinationId: string; position: number }) =>
    supabase.from('trip_destinations').insert({ trip_id: tripId, destination_id: destinationId, position }),
  )

export const useAddSearchedStop = (tripId: string) =>
  useTripWrite((p: PlaceSuggestion) =>
    supabase.rpc('add_trip_place', { p_trip_id: tripId, p_name: p.name, p_region: p.region, p_country_code: p.countryCode, p_lat: p.lat, p_lon: p.lon, p_osm_ref: p.osmRef }),
  )

/** A Hot List site as the last stop, linked to the catalogue (so list progress counts it), with no wishlist entry. */
export const useAddCatalogStop = (tripId: string) =>
  useTripWrite((placeId: string) => supabase.rpc('add_trip_catalog_stop', { p_trip_id: tripId, p_place_id: placeId }))

export const useRemoveStop = () => useTripWrite((stopId: string) => supabase.from('trip_destinations').delete().eq('id', stopId))

export const useSetPlannedDate = () =>
  useTripWrite(({ stopId, date }: { stopId: string; date: string | null }) => supabase.from('trip_destinations').update({ planned_date: date }).eq('id', stopId))

/** Links a visit to this trip, or unlinks it (tripId null). The visit's own date is untouched. */
export const useLinkVisit = () =>
  useTripWrite(({ visitId, tripId }: { visitId: string; tripId: string | null }) => supabase.from('visits').update({ trip_id: tripId }).eq('id', visitId))

/** Saves a new stop order atomically; the list moves at once and rolls back on failure via the refetch. */
export function useReorderStops(tripId: string) {
  const qc = useQueryClient()
  const write = useTripWrite((ids: string[]) => supabase.rpc('reorder_trip_stops', { p_trip_id: tripId, p_stop_ids: ids }))
  return {
    ...write,
    reorder: (stops: Stop[]) => {
      qc.setQueryData(['trips', tripId, 'stops'], stops)
      write.mutate(stops.map((s) => s.id))
    },
  }
}

/** Ids of the photos linked to this trip. */
export function useTripPhotoIds(tripId: string) {
  return useQuery({
    queryKey: ['trips', tripId, 'photo-links'],
    queryFn: async ({ signal }) => new Set((await fetchAll('photo_links', 'id, photo_id', 'id', signal, (q) => q.eq('trip_id', tripId))).map((r) => r.photo_id as string)),
  })
}

/** Links photos to this trip by hand; nothing is linked without the user's click. */
export function useLinkTripPhotos(tripId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (photoIds: string[]) => {
      const { error } = await supabase.from('photo_links').insert(photoIds.map((photo_id) => ({ photo_id, trip_id: tripId, source: 'manual' })))
      if (error) throw error
    },
    onSettled: () => Promise.all([['trips', tripId, 'photo-links'], ['photos']].map((queryKey) => qc.invalidateQueries({ queryKey }))),
  })
}
