import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

export type MapViewPref = 'india' | 'world' | 'auto'

/** The signed-in user's starting map view; no profile row means 'auto'. */
export function useMapViewPref() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: async (): Promise<MapViewPref> => {
      const { data, error } = await supabase.from('profiles').select('preferred_map_view').maybeSingle()
      if (error) throw error
      return (data?.preferred_map_view as MapViewPref | undefined) ?? 'auto'
    },
  })
}

export function useSetMapViewPref() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (view: MapViewPref) => {
      // user_id defaults to auth.uid(), so the upsert targets the caller's own row.
      const { error } = await supabase.from('profiles').upsert({ preferred_map_view: view, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
      if (error) throw error
    },
    onSuccess: (_, view) => qc.setQueryData(['profile'], view),
  })
}
