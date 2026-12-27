import { supabase } from './supabase'

const select = (table: string, columns: string) => supabase.from(table).select(columns)
type Query = ReturnType<typeof select>

const PAGE = 1000 // PostgREST's default max rows per request

/**
 * Every row the caller can see (RLS limits it to their own), paged past the 1,000-row cap.
 * orderBy must uniquely order the rows (one unique column, or all columns of a unique key): paging
 * without a stable order can repeat or skip rows between pages.
 */
export async function fetchAll(
  table: string,
  columns: string,
  orderBy: string | string[],
  signal?: AbortSignal,
  filter?: (q: Query) => Query, // e.g. (q) => q.is('archived_at', null)
): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = []
  for (let from = 0; ; from += PAGE) {
    let q = select(table, columns)
    if (filter) q = filter(q)
    for (const col of [orderBy].flat()) q = q.order(col)
    q = q.range(from, from + PAGE - 1)
    if (signal) q = q.abortSignal(signal)
    const { data, error } = await q
    if (error) throw error
    rows.push(...(data as unknown as Record<string, unknown>[]))
    if (data.length < PAGE) return rows
  }
}
