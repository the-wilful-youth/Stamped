import type { MapDestination, MapFilters } from './types'

export function applyFilters(destinations: MapDestination[], filters: MapFilters): MapDestination[] {
  const { statuses, sacredOnly } = filters
  return destinations.filter((d) => (statuses.size === 0 || statuses.has(d.status)) && (!sacredOnly || d.sacred))
}
