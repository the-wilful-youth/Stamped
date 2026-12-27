import type { DatePrecision } from './dates'
import type { MapDestination, MapFilters } from './types'

/** Per destination: every tag on any of its visits, and the year of its earliest dated visit (null if none is dated). */
export interface VisitMeta {
  tags: ReadonlySet<string>
  firstYear: number | null
}

export function applyFilters(destinations: MapDestination[], filters: MapFilters, meta?: ReadonlyMap<string, VisitMeta>): MapDestination[] {
  const { statuses, sacredOnly, tags, year } = filters
  return destinations.filter((d) => {
    if ((statuses.size > 0 && !statuses.has(d.status)) || (sacredOnly && !d.sacred)) return false
    const m = meta?.get(d.id)
    if (tags?.size && !(m && [...tags].some((t) => m.tags.has(t)))) return false
    // Undated-only and unvisited places have no first year, so they show only under "All".
    return year == null || (m?.firstYear != null && m.firstYear <= year)
  })
}

export interface VisitRow {
  destinationId: string
  startDate: string | null
  precision: DatePrecision
  tags: string[]
}

export function buildVisitMeta(rows: VisitRow[]): Map<string, VisitMeta> {
  const out = new Map<string, { tags: Set<string>; firstYear: number | null }>()
  for (const r of rows) {
    let m = out.get(r.destinationId)
    if (!m) out.set(r.destinationId, (m = { tags: new Set(), firstYear: null }))
    for (const t of r.tags) m.tags.add(t)
    if (r.startDate && r.precision !== 'unknown') {
      const y = Number(r.startDate.slice(0, 4))
      if (m.firstYear === null || y < m.firstYear) m.firstYear = y
    }
  }
  return out
}

/** Tags by number of visits carrying them, most used first (ties alphabetical). */
export function tagCounts(rows: Pick<VisitRow, 'tags'>[]): [tag: string, visits: number][] {
  const n = new Map<string, number>()
  for (const r of rows) for (const t of r.tags) n.set(t, (n.get(t) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

/** How a typed tag is stored: lower-case, single-spaced, at most 30 chars (the DB check rejects anything else). '' = nothing to add. */
export const normalizeTag = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 30).trim()
