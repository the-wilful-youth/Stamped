import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DatePrecision } from '../../domain/dates'
import { supabase } from '../../lib/supabase'

export interface Place {
  id: string
  name: string
  region: string | null
  countryCode: string
  archived: boolean
  bestTimeNotes: string | null
}

/** The destination row itself, so a place with no visit or wish left (absent from the status view) still opens. */
export function usePlace(id: string) {
  return useQuery({
    queryKey: ['destinations', id],
    queryFn: async (): Promise<Place | null> => {
      const { data, error } = await supabase.from('destinations').select('id, name, region, country_code, archived_at, best_time_notes').eq('id', id).maybeSingle()
      if (error) throw error
      if (!data) return null
      return { id: data.id, name: data.name, region: data.region, countryCode: data.country_code, archived: data.archived_at !== null, bestTimeNotes: data.best_time_notes }
    },
  })
}

export function useSavePlaceNotes(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (notes: string) => {
      const { error } = await supabase.from('destinations').update({ best_time_notes: notes.trim() || null }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['destinations', id] }),
  })
}

export interface FullVisit {
  id: string
  startDate: string | null
  precision: DatePrecision
  note: string | null
  tags: string[]
  companions: string | null
}

/** Visits with notes. Under ['visits', id] so the map's visit mutations refresh it too. */
export function useFullVisits(id: string) {
  return useQuery({
    queryKey: ['visits', id, 'full'],
    queryFn: async (): Promise<FullVisit[]> => {
      const { data, error } = await supabase
        .from('visits')
        .select('id, start_date, date_precision, note, tags, companions')
        .eq('destination_id', id)
        .order('start_date', { ascending: false, nullsFirst: false })
      if (error) throw error
      return data.map((r) => ({ id: r.id, startDate: r.start_date, precision: r.date_precision, note: r.note, tags: r.tags, companions: r.companions }))
    },
  })
}

function useVisitWrite<V>(write: (vars: V) => PromiseLike<{ error: unknown }>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: V) => {
      const { error } = await write(vars)
      if (error) throw error
    },
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['destinations'] }), qc.invalidateQueries({ queryKey: ['visits'] })]),
  })
}

export const useAddDatedVisit = (destinationId: string) =>
  useVisitWrite(({ startDate, precision }: { startDate: string | null; precision: DatePrecision }) =>
    supabase.from('visits').insert({ destination_id: destinationId, start_date: startDate, end_date: startDate, date_precision: precision }),
  )

export const useSaveVisitDetails = () =>
  useVisitWrite(({ visitId, note, tags, companions }: { visitId: string; note: string; tags: string[]; companions: string }) =>
    supabase.from('visits').update({ note: note.trim() || null, tags, companions: companions.trim() || null }).eq('id', visitId),
  )
