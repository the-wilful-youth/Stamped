// Shared M1 contract. Owned by the lead; subagents import, don't edit.
export type DestinationStatus = 'visited' | 'planned' | 'wishlist'
export type MapView = 'india' | 'world'

/** What the map needs per destination. In M2 this comes from the `destination_status` view. */
export interface MapDestination {
  id: string
  name: string
  region: string | null // state / province
  countryCode: string // ISO 3166-1 alpha-2, 'IN' for India
  lat: number
  lon: number
  status: DestinationStatus
  sacred: boolean // member of any Sacred India collection
}

export interface MapFilters {
  statuses: ReadonlySet<DestinationStatus> // empty set = show all
  sacredOnly: boolean
  tags?: ReadonlySet<string> // empty or absent = any; else a place matches if any of its visits has one of these
  year?: number | null // null or absent = all; else only places first visited (dated) in or before this year
}

export interface ConstellationMapProps {
  destinations: MapDestination[] // already filtered
  view: MapView
  selectedId: string | null
  onSelect: (id: string | null) => void
  pending: { lat: number; lon: number } | null // a searched place not saved yet
  homeSignal?: number // bump to fly back to the view's starting camera (e.g. a panel was closed)
  flyToSelected?: boolean // move the camera when selectedId changes from outside (e.g. trip replay)
  route?: [number, number][] // [lon, lat] points joined by a dashed line in order (e.g. a trip's stops)
  onPickPoint?: (p: { lat: number; lon: number }) => void // set = pin mode: the next click (or 'Pin the centre') picks a point
  photos?: { id: string; lat: number; lon: number }[] // geotagged photos, drawn as square markers (main map only)
  onOpenPhoto?: (id: string) => void
}
