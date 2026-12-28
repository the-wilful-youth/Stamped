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

export interface HomeBase {
  name: string
  lat: number
  lon: number
}

/** The user's private home base, or null if unset. Before migration 0026 the columns don't exist (42703): null. */
export function useHomeBase() {
  return useQuery({
    queryKey: ['profile', 'home'],
    queryFn: async (): Promise<HomeBase | null> => {
      const { data, error } = await supabase.from('profiles').select('home_name, home_lat, home_lon').maybeSingle()
      if (error?.code === '42703') return null
      if (error) throw error
      return data?.home_name ? { name: data.home_name as string, lat: data.home_lat as number, lon: data.home_lon as number } : null
    },
  })
}

export function useSetHomeBase() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (home: HomeBase | null) => {
      const { error } = await supabase
        .from('profiles')
        .upsert({ home_name: home?.name ?? null, home_lat: home?.lat ?? null, home_lon: home?.lon ?? null, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
      if (error) throw error
    },
    onSuccess: (_, home) => qc.setQueryData(['profile', 'home'], home),
  })
}
