import { useEffect, useRef, useState } from 'react'
import {
  AttributionControl,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  Popup,
  type ExpressionSpecification,
  type GeoJSONSource,
  type MapGeoJSONFeature,
  type Point as ScreenPoint,
  type PointLike,
  setWorkerUrl,
} from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { FeatureCollection, Point } from 'geojson'
import type { ConstellationMapProps } from '../../domain/types'
import { CAMERA, loadBorders } from '../../lib/geo'

// OpenFreeMap: free OpenStreetMap vector tiles, no API key. Attribution is shown by MapLibre's control.
const STYLE_URL = 'https://tiles.openfreemap.org/styles/dark'
const FOCUS_ZOOM = 15 // street level: nearby temples and landmarks are labelled from z14
const HIT_PX = 8 // touch-friendly slop around markers
const MARKER_LAYERS = ['clusters', 'places']

// Vite pre-bundles MapLibre away from its worker file, so MapLibre can't find it on its own.
setWorkerUrl(workerUrl)

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export default function ConstellationMap({ destinations, view, selectedId, onSelect, pending, flyToSelected = false }: ConstellationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const onSelectRef = useRef(onSelect)
  const viewRef = useRef(view)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [bordersFailed, setBordersFailed] = useState(false)

  useEffect(() => {
    onSelectRef.current = onSelect
  })

  // Create the map once; props flow in through the effects below.
  useEffect(() => {
    const c = {
      bg: cssVar('--color-bg'),
      text: cssVar('--color-text'),
      muted: cssVar('--color-muted'),
      visited: cssVar('--color-visited'),
      wishlist: cssVar('--color-wishlist'),
      planned: cssVar('--color-planned'),
      sacred: cssVar('--color-sacred'),
    }
    const statusColor: ExpressionSpecification = ['match', ['get', 'status'], 'visited', c.visited, 'planned', c.planned, c.wishlist]
    const notCluster: ExpressionSpecification = ['!', ['has', 'point_count']]
    const isWishlist: ExpressionSpecification = ['==', ['get', 'status'], 'wishlist']

    const map = new MapLibreMap({
      container: containerRef.current!,
      style: STYLE_URL,
      center: CAMERA[viewRef.current].center,
      zoom: CAMERA[viewRef.current].zoom,
      attributionControl: false,
    })
    mapRef.current = map
    // Bottom-left, so the place panel (right on desktop) never covers them.
    map.addControl(new AttributionControl({ compact: true }), 'bottom-left')
    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-left')
    map.addControl(
      {
        onAdd: () => {
          const box = document.createElement('div')
          box.className = 'maplibregl-ctrl maplibregl-ctrl-group'
          const btn = document.createElement('button')
          btn.type = 'button'
          btn.title = btn.ariaLabel = 'Reset view'
          btn.textContent = '⟲'
          btn.onclick = () => map.flyTo(CAMERA[viewRef.current])
          box.append(btn)
          return box
        },
        onRemove: () => {},
      },
      'bottom-left',
    )
    map.on('error', (e) => {
      console.error(e.error)
      if (!map.isStyleLoaded()) setFailed(true)
    })

    map.on('style.load', () => {
      map.setProjection({ type: 'globe' })

      // Hide the tiles' de facto borders; India-POV borders are drawn below instead.
      for (const layer of map.getStyle().layers) {
        if ('source-layer' in layer && layer['source-layer'] === 'boundary') map.setLayoutProperty(layer.id, 'visibility', 'none')
      }

      // The dark style has no points of interest; add temples, landmarks, shops etc. at street zoom.
      map.addLayer({
        id: 'poi',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'poi',
        minzoom: 14,
        filter: ['has', 'name'],
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
          'text-max-width': 8,
          'symbol-sort-key': ['get', 'rank'],
        },
        paint: {
          'text-color': ['match', ['get', 'class'], 'place_of_worship', c.sacred, c.muted],
          'text-halo-color': c.bg,
          'text-halo-width': 1.2,
        },
      })

      // Your places. Clustering merges nearby ones into one brighter, bigger dot with a count.
      map.addSource('places', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, cluster: true, clusterRadius: 36, clusterMaxZoom: 13 })
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'places',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': c.visited,
          'circle-opacity': ['interpolate', ['linear'], ['get', 'point_count'], 2, 0.35, 25, 0.85],
          'circle-radius': ['interpolate', ['linear'], ['get', 'point_count'], 2, 11, 50, 24],
          'circle-stroke-color': c.visited,
          'circle-stroke-width': 1,
        },
      })
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'places',
        filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Regular'], 'text-size': 11 },
        paint: { 'text-color': c.bg },
      })
      map.addLayer({
        id: 'place-glow',
        type: 'circle',
        source: 'places',
        filter: notCluster,
        paint: { 'circle-radius': 10, 'circle-color': statusColor, 'circle-opacity': 0.18 },
      })
      // Shape carries meaning, not just colour: filled = visited, ring = wishlist.
      // shortcut: diamond for sacred sites and pulse for planned come with M4/M5, when those statuses exist in data.
      map.addLayer({
        id: 'places',
        type: 'circle',
        source: 'places',
        filter: notCluster,
        paint: {
          'circle-radius': 4.5,
          'circle-color': statusColor,
          'circle-opacity': ['case', isWishlist, 0, 1],
          'circle-stroke-color': statusColor,
          'circle-stroke-width': ['case', isWishlist, 1.5, 0],
        },
      })
      map.addLayer({
        id: 'place-selected',
        type: 'circle',
        source: 'places',
        filter: ['==', ['get', 'id'], ''],
        paint: { 'circle-radius': 11, 'circle-opacity': 0, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.5 },
      })
      map.addLayer({
        id: 'place-labels',
        type: 'symbol',
        source: 'places',
        filter: notCluster,
        minzoom: 5,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 12,
          'text-anchor': 'left',
          'text-offset': [0.9, 0],
          'text-optional': true,
        },
        paint: { 'text-color': c.text, 'text-halo-color': c.bg, 'text-halo-width': 1.5 },
      })

      loadBorders().then(
        (borders) => {
          if (mapRef.current !== map) return // unmounted meanwhile
          map.addSource('borders', { type: 'geojson', data: borders })
          map.addLayer(
            { id: 'borders', type: 'line', source: 'borders', paint: { 'line-color': c.muted, 'line-opacity': 0.5, 'line-width': 0.8 } },
            'clusters',
          )
        },
        (err: unknown) => {
          console.error(err)
          if (mapRef.current === map) setBordersFailed(true) // tile borders stay hidden, so say why there are none
        },
      )
      setReady(true)
    })

    const hitAt = (p: ScreenPoint): MapGeoJSONFeature | undefined => {
      if (!map.getLayer('places')) return undefined
      const box: [PointLike, PointLike] = [[p.x - HIT_PX, p.y - HIT_PX], [p.x + HIT_PX, p.y + HIT_PX]]
      return map.queryRenderedFeatures(box, { layers: MARKER_LAYERS })[0]
    }

    const tip = new Popup({ closeButton: false, closeOnClick: false, offset: 12, className: 'stamped-tip' })
    map.on('mousemove', (e) => {
      const f = hitAt(e.point)
      map.getCanvas().style.cursor = f ? 'pointer' : ''
      if (!f) return void tip.remove()
      const n = f.properties.point_count as number | undefined
      tip
        .setLngLat((f.geometry as Point).coordinates as [number, number])
        .setText(n ? `${n} places · click to zoom in` : (f.properties.name as string))
        .addTo(map)
    })
    map.on('mouseout', () => tip.remove())

    map.on('click', (e) => {
      const f = hitAt(e.point)
      tip.remove()
      if (!f) return onSelectRef.current(null)
      const center = (f.geometry as Point).coordinates as [number, number]
      if (f.properties.point_count) {
        // A bright dot is several places: zoom until it splits.
        void (map.getSource('places') as GeoJSONSource)
          .getClusterExpansionZoom(f.properties.cluster_id as number)
          .then((zoom) => map.easeTo({ center, zoom: zoom + 0.5 }))
        return
      }
      onSelectRef.current(f.properties.id as string)
      map.flyTo({ center, zoom: Math.max(map.getZoom(), FOCUS_ZOOM) })
    })

    return () => {
      mapRef.current = null
      map.remove()
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    const data: FeatureCollection = {
      type: 'FeatureCollection',
      features: destinations.map((d) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [d.lon, d.lat] },
        properties: { id: d.id, name: d.name, status: d.status },
      })),
    }
    ;(mapRef.current!.getSource('places') as GeoJSONSource).setData(data)
  }, [destinations, ready])

  useEffect(() => {
    if (ready) mapRef.current!.setFilter('place-selected', ['==', ['get', 'id'], selectedId ?? ''])
  }, [selectedId, ready])

  // Only the id triggers a flight, so a refetch with new destination objects doesn't move the camera.
  const destsRef = useRef(destinations)
  useEffect(() => {
    destsRef.current = destinations
  }, [destinations])
  useEffect(() => {
    if (!ready || !flyToSelected || !selectedId) return
    const d = destsRef.current.find((x) => x.id === selectedId)
    if (d) mapRef.current!.flyTo({ center: [d.lon, d.lat], zoom: Math.max(mapRef.current!.getZoom(), 8) })
  }, [selectedId, ready, flyToSelected])

  useEffect(() => {
    if (viewRef.current === view) return
    viewRef.current = view
    mapRef.current!.flyTo(CAMERA[view])
  }, [view])

  // A searched place: drop a pin and fly to street level so its neighbourhood is visible.
  useEffect(() => {
    if (!pending) return
    const map = mapRef.current!
    const pin = new Marker({ color: cssVar('--color-planned') }).setLngLat([pending.lon, pending.lat]).addTo(map)
    map.flyTo({ center: [pending.lon, pending.lat], zoom: FOCUS_ZOOM })
    return () => {
      pin.remove()
    }
  }, [pending])

  const n = destinations.length
  const label = `Map of ${view === 'india' ? 'India' : 'the world'}, ${n} ${n === 1 ? 'place' : 'places'}`
  return (
    <div role="application" aria-label={label} className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" /> {/* maplibre CSS forces position: relative */}
      {failed && <p className="absolute inset-x-0 top-28 text-center text-sm text-muted">Couldn't load the map. Check your connection.</p>}
      {bordersFailed && !failed && (
        <p role="status" className="absolute right-3 top-3 chrome rounded-lg px-3 py-1.5 text-xs text-muted">Country borders didn't load. Reload to try again.</p>
      )}
    </div>
  )
}
