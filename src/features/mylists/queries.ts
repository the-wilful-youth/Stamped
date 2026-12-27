import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '../../lib/fetchAll'
import { supabase } from '../../lib/supabase'

export interface MyList {
  id: string
  name: string
  description: string | null
  items: { destinationId: string; position: number }[] // in list order
}

const KEY = ['my-lists']

export function useMyLists() {
  return useQuery({
    queryKey: KEY,
    queryFn: async ({ signal }): Promise<MyList[]> => {
      const rows = await fetchAll('user_lists', 'id, name, description, created_at, user_list_items(destination_id, position)', 'id', signal)
      return rows
        .sort((a, b) => (a.created_at as string).localeCompare(b.created_at as string))
        .map((r) => ({
          id: r.id as string,
          name: r.name as string,
          description: r.description as string | null,
          items: (r.user_list_items as { destination_id: string; position: number }[])
            .map((i) => ({ destinationId: i.destination_id, position: i.position }))
            .sort((a, b) => a.position - b.position || a.destinationId.localeCompare(b.destinationId)),
        }))
    },
  })
}

/** Runs a write, then refetches the lists. Lists never change a place's status, so the map is untouched. */
function useListWrite<V>(write: (vars: V) => PromiseLike<{ error: unknown }>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: V) => {
      const { error } = await write(vars)
      if (error) throw error
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export interface ListFields {
  name: string
  description: string
}
const row = (f: ListFields) => ({ name: f.name.trim(), description: f.description.trim() || null })

export const useCreateList = () => useListWrite((f: ListFields) => supabase.from('user_lists').insert(row(f)))
export const useUpdateList = (id: string) => useListWrite((f: ListFields) => supabase.from('user_lists').update(row(f)).eq('id', id))
export const useDeleteList = () => useListWrite((id: string) => supabase.from('user_lists').delete().eq('id', id))
export const useAddItem = (listId: string) =>
  useListWrite(({ destinationId, position }: { destinationId: string; position: number }) =>
    supabase.from('user_list_items').insert({ list_id: listId, destination_id: destinationId, position }),
  )
export const useRemoveItem = (listId: string) =>
  useListWrite((destinationId: string) => supabase.from('user_list_items').delete().eq('list_id', listId).eq('destination_id', destinationId))
