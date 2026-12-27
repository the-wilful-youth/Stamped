import type { MultiLineString } from 'geojson'
import { mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { MapDestination, MapView } from '../domain/types'

let borders: Promise<MultiLineString> | null = null

/**
 * Country borders as India officially draws them (Natural Earth India-POV). The map tiles' own borders
 * follow de facto lines, so they are hidden and these are drawn instead. Only shared borders: coasts come from the tiles.
 */
export function loadBorders(): Promise<MultiLineString> {
  borders ??= fetch(`${import.meta.env.BASE_URL}geo/world.topo.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Failed to load borders (${r.status})`)
      return r.json() as Promise<Topology>
    })
    .then((topo) => mesh(topo, Object.values(topo.objects)[0] as GeometryCollection, (a, b) => a !== b))
  borders.catch(() => (borders = null)) // don't cache failures, so a retry refetches
  return borders
}

/** Where each view's camera looks. Zoom is MapLibre's (0 = whole planet). */
export const CAMERA: Record<MapView, { center: [number, number]; zoom: number }> = {
  india: { center: [80, 22], zoom: 3.6 },
  world: { center: [80, 15], zoom: 1.4 },
}

/** 'world' if any destination is outside India, else 'india'. */
export function defaultView(destinations: MapDestination[]): MapView {
  return destinations.some((d) => d.countryCode !== 'IN') ? 'world' : 'india'
}
