import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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
import { extendsByOne } from '../../domain/replay'
import type { ConstellationMapProps } from '../../domain/types'
import { CAMERA, loadBorders } from '../../lib/geo'
import MapStyleToggle from './MapStyleToggle'
import { loadMapStyle, saveMapStyle, type MapStyle } from './mapStyle'

// OpenFreeMap: free OpenStreetMap vector tiles, no API key. Attribution is shown by MapLibre's control.
const STYLE_URL: Record<MapStyle, string> = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  satellite: 'https://tiles.openfreemap.org/styles/dark', // imagery covers the base shapes; only its labels show
  light: 'https://tiles.openfreemap.org/styles/positron',
}
// The theme's pale marker colours vanish on a light basemap; these are the print palette from index.css (>= 5:1 on white).
const LIGHT = { bg: '#ffffff', text: '#15141a', muted: '#55525e', visited: '#2f6f9a', wishlist: '#5a4f8c', planned: '#1d7480', sacred: '#8a5d0c' }
const ARCGIS_KEY = import.meta.env.VITE_ARCGIS_API_KEY as string | undefined
const SATELLITE_TILES = ARCGIS_KEY
  ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${encodeURIComponent(ARCGIS_KEY)}`
  : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
const SAT_FADE = [11, 14] // zoom where the dark map fades into imagery; labels brighten over the same range
const FOCUS_ZOOM = 15 // street level: nearby temples and landmarks are labelled from z14
const HIT_PX = 8 // touch-friendly slop around markers
const MARKER_LAYERS = ['clusters', 'places', 'places-sacred']
const PHOTO_LAYERS = ['photo-clusters', 'photo-points']
const PHOTO_CLUSTER_MAX = 16 // past this, photos taken at one spot stay merged; clicking opens the first
const ROUTE_DRAW_MS = 1500 // a new route segment grows over about one camera flight

// Vite pre-bundles MapLibre away from its worker file, so MapLibre can't find it on its own.
setWorkerUrl(workerUrl)

/** A diamond as an SDF mask, so one image can be tinted per status with icon-color. Drawn at 2x for crisp edges. */
function diamondImage(hollow: boolean) {
  const size = 28
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const m = size / 2
  const r = m - 3
  ctx.beginPath()
  ctx.moveTo(m, m - r)
  ctx.lineTo(m + r, m)
  ctx.lineTo(m, m + r)
  ctx.lineTo(m - r, m)
  ctx.closePath()
  if (hollow) {
    ctx.lineWidth = 3
    ctx.stroke()
  } else ctx.fill()
  return ctx.getImageData(0, 0, size, size)
}

/** A rounded square SDF for photo markers: a different shape from every place marker. */
function squareImage() {
  const size = 24
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.beginPath()
  ctx.roundRect(4, 4, size - 8, size - 8, 3)
  ctx.fill()
  return ctx.getImageData(0, 0, size, size)
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export default function ConstellationMap({ destinations, view, selectedId, onSelect, pending, flyToSelected = false, homeSignal = 0, onPickPoint, route, photos, onOpenPhoto }: ConstellationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const onSelectRef = useRef(onSelect)
  const viewRef = useRef(view)
  // Bumps on every style load: a style switch wipes our sources and layers, so data effects re-run on it.
  const [styleGen, setStyleGen] = useState(0)
  const ready = styleGen > 0
  const [mapStyle, setMapStyle] = useState(loadMapStyle)
  const modeRef = useRef(mapStyle) // the style currently loaded (or loading)
  const [styleSlot, setStyleSlot] = useState<HTMLElement | null>(null)
  const [failed, setFailed] = useState(false)
  const [bordersFailed, setBordersFailed] = useState(false)

  const onPickRef = useRef(onPickPoint)
  const onPhotoRef = useRef(onOpenPhoto)
  useEffect(() => {
    onSelectRef.current = onSelect
    onPickRef.current = onPickPoint
    onPhotoRef.current = onOpenPhoto
  })

  // Create the map once; props flow in through the effects below.
  useEffect(() => {
    const theme = {
      bg: cssVar('--color-bg'),
      text: cssVar('--color-text'),
      muted: cssVar('--color-muted'),
      visited: cssVar('--color-visited'),
      wishlist: cssVar('--color-wishlist'),
      planned: cssVar('--color-planned'),
      sacred: cssVar('--color-sacred'),
    }
    const notCluster: ExpressionSpecification = ['!', ['has', 'point_count']]
    const isWishlist: ExpressionSpecification = ['==', ['get', 'status'], 'wishlist']
    const isSacred: ExpressionSpecification = ['==', ['get', 'sacred'], true]
    let loads = 0

    const map = new MapLibreMap({
      container: containerRef.current!,
      style: STYLE_URL[modeRef.current],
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
    // Basemap choice: a React radio group portalled into a control slot, stacked above zoom and reset.
    map.addControl(
      {
        onAdd: () => {
          const slot = document.createElement('div')
          slot.className = 'maplibregl-ctrl'
          setStyleSlot(slot)
          return slot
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
      const gen = ++loads
      const mode = modeRef.current
      const c = mode === 'light' ? LIGHT : theme
      const halo = mode === 'light' ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.85)'
      const statusColor: ExpressionSpecification = ['match', ['get', 'status'], 'visited', c.visited, 'planned', c.planned, c.wishlist]
      map.setProjection({ type: 'globe' })

      // Hide the tiles' de facto borders (India-POV borders are drawn below) and switch
      // bilingual place/water/peak labels to single-line English without altering colours or coastlines.
      for (const layer of map.getStyle().layers) {
        const src = 'source-layer' in layer ? layer['source-layer'] : undefined
        if (src === 'boundary') {
          map.setLayoutProperty(layer.id, 'visibility', 'none')
          continue
        }
        if (layer.type === 'symbol' && (src === 'place' || src === 'water_name' || src === 'mountain_peak') && layer.layout && 'text-field' in layer.layout) {
          try {
            map.setLayoutProperty(layer.id, 'text-field', ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']])
          } catch (err) {
            console.warn(`Skipped English label override for "${layer.id}"`, err)
          }
        }
      }

      // Dark Atlas: satellite fades in towards street zoom (where a picked search result lands) and out as you zoom back.
      // Satellite: imagery at every zoom. Clean Light: no imagery.
      // Placed above every base road/building/land shape (they'd paint over the imagery), so only labels and markers stay on top.
      if (mode !== 'light') {
        const always = mode === 'satellite'
        const baseLayers = map.getStyle().layers
        const lastShape = baseLayers.findLastIndex((l) => l.type !== 'symbol')
        const aboveImagery = baseLayers[lastShape + 1]?.id
        map.addSource('satellite', {
          type: 'raster',
          tiles: [SATELLITE_TILES],
          tileSize: 256,
          maxzoom: 19,
          attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
        })
        map.addLayer(
          always
            ? { id: 'satellite', type: 'raster', source: 'satellite' }
            : { id: 'satellite', type: 'raster', source: 'satellite', minzoom: 10, paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], SAT_FADE[0], 0, SAT_FADE[1], 1] } },
          aboveImagery,
        )
        // Road and water names sit among the shapes in this style; lift them above the imagery too.
        for (const l of baseLayers.slice(0, lastShape)) if (l.type === 'symbol') map.moveLayer(l.id, aboveImagery)
        // The style's dim grey labels vanish on imagery: brighten them, with a firmer halo, where the imagery shows.
        for (const l of baseLayers) {
          if (l.type !== 'symbol') continue
          const color = map.getPaintProperty(l.id, 'text-color')
          if (typeof color !== 'string') continue
          map.setPaintProperty(l.id, 'text-color', always ? c.text : ['interpolate', ['linear'], ['zoom'], SAT_FADE[0], color, SAT_FADE[1], c.text])
          map.setPaintProperty(l.id, 'text-halo-color', halo)
          map.setPaintProperty(l.id, 'text-halo-width', always ? 1.6 : ['interpolate', ['linear'], ['zoom'], SAT_FADE[0], 1, SAT_FADE[1], 1.6])
        }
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
          'text-color': ['match', ['get', 'class'], 'place_of_worship', c.sacred, c.text],
          'text-halo-color': halo,
          'text-halo-width': 1.6,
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
          'circle-opacity': ['interpolate', ['linear'], ['get', 'point_count'], 2, mode === 'light' ? 0.7 : 0.35, 25, 0.85],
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
      // Trip routes: straight dashed segments between stops, drawn under the markers.
      map.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': c.visited, 'line-opacity': mode === 'dark' ? 0.45 : 0.8, 'line-width': 1.5, 'line-dasharray': [2, 2] },
      })
      // Geotagged photos (main map, when toggled): grey squares with a light edge, under the places.
      map.addSource('photos', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, cluster: true, clusterRadius: 30, clusterMaxZoom: PHOTO_CLUSTER_MAX })
      if (!map.hasImage('photo-square')) map.addImage('photo-square', squareImage(), { sdf: true, pixelRatio: 2 })
      map.addLayer({
        id: 'photo-clusters',
        type: 'symbol',
        source: 'photos',
        filter: ['has', 'point_count'],
        layout: {
          'icon-image': 'photo-square',
          'icon-size': ['interpolate', ['linear'], ['get', 'point_count'], 2, 1.6, 50, 2.4],
          'icon-allow-overlap': true,
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 10,
          'text-allow-overlap': true,
        },
        paint: { 'icon-color': c.muted, 'icon-halo-color': c.text, 'icon-halo-width': 1, 'text-color': c.bg },
      })
      map.addLayer({
        id: 'photo-points',
        type: 'symbol',
        source: 'photos',
        filter: notCluster,
        layout: { 'icon-image': 'photo-square', 'icon-allow-overlap': true },
        paint: { 'icon-color': c.muted, 'icon-halo-color': c.text, 'icon-halo-width': 1 },
      })
      map.addLayer({
        id: 'place-glow',
        type: 'circle',
        source: 'places',
        filter: notCluster,
        paint: { 'circle-radius': 10, 'circle-color': statusColor, 'circle-opacity': 0.18 },
      })
      // Shape carries meaning, not just colour: filled = visited/planned, hollow = wishlist,
      // diamond = sacred (still tinted by status), and a pulsing ring = planned.
      map.addLayer({
        id: 'place-pulse',
        type: 'circle',
        source: 'places',
        filter: ['all', notCluster, ['==', ['get', 'status'], 'planned']],
        paint: { 'circle-radius': 9, 'circle-opacity': 0, 'circle-stroke-color': c.planned, 'circle-stroke-width': 1.2, 'circle-stroke-opacity': 0.5 },
      })
      map.addLayer({
        id: 'places',
        type: 'circle',
        source: 'places',
        filter: ['all', notCluster, ['!', isSacred]],
        paint: {
          'circle-radius': 4.5,
          'circle-color': statusColor,
          'circle-opacity': ['case', isWishlist, 0, 1],
          'circle-stroke-color': statusColor,
          'circle-stroke-width': ['case', isWishlist, 1.5, 0],
        },
      })
      if (!map.hasImage('diamond')) map.addImage('diamond', diamondImage(false), { sdf: true, pixelRatio: 2 })
      if (!map.hasImage('diamond-ring')) map.addImage('diamond-ring', diamondImage(true), { sdf: true, pixelRatio: 2 })
      map.addLayer({
        id: 'places-sacred',
        type: 'symbol',
        source: 'places',
        filter: ['all', notCluster, isSacred],
        layout: { 'icon-image': ['case', isWishlist, 'diamond-ring', 'diamond'], 'icon-allow-overlap': true, 'icon-ignore-placement': true },
        paint: { 'icon-color': statusColor },
      })
      map.addLayer({
        id: 'place-selected',
        type: 'circle',
        source: 'places',
        filter: ['==', ['get', 'id'], ''],
        paint: { 'circle-radius': 11, 'circle-opacity': 0, 'circle-stroke-color': c.text, 'circle-stroke-width': 1.5 },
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
          if (mapRef.current !== map || gen !== loads) return // unmounted or restyled meanwhile
          map.addSource('borders', { type: 'geojson', data: borders })
          const sat = mode === 'satellite'
          map.addLayer(
            { id: 'borders', type: 'line', source: 'borders', paint: { 'line-color': sat ? c.text : c.muted, 'line-opacity': sat ? 0.6 : 0.5, 'line-width': sat ? 1 : 0.8 } },
            'clusters',
          )
        },
        (err: unknown) => {
          console.error(err)
          if (mapRef.current === map) setBordersFailed(true) // tile borders stay hidden, so say why there are none
        },
      )
      setFailed(false)
      setStyleGen(gen)
    })

    // Places win over photos when both are under the pointer.
    const hitAt = (p: ScreenPoint): MapGeoJSONFeature | undefined => {
      if (!map.getLayer('places')) return undefined
      const box: [PointLike, PointLike] = [[p.x - HIT_PX, p.y - HIT_PX], [p.x + HIT_PX, p.y + HIT_PX]]
      return map.queryRenderedFeatures(box, { layers: MARKER_LAYERS })[0] ?? map.queryRenderedFeatures(box, { layers: PHOTO_LAYERS })[0]
    }
    const isPhoto = (f: MapGeoJSONFeature) => f.source === 'photos'

    const tip = new Popup({ closeButton: false, closeOnClick: false, offset: 12, className: 'stamped-tip' })
    map.on('mousemove', (e) => {
      const f = hitAt(e.point)
      map.getCanvas().style.cursor = f ? 'pointer' : ''
      if (!f) return void tip.remove()
      const n = f.properties.point_count as number | undefined
      tip
        .setLngLat((f.geometry as Point).coordinates as [number, number])
        .setText(isPhoto(f) ? (n ? `${n} photos · click to see them` : 'Photo · click to open') : n ? `${n} places · click to zoom in` : (f.properties.name as string))
        .addTo(map)
    })
    map.on('mouseout', () => tip.remove())

    map.on('click', (e) => {
      if (onPickRef.current) return onPickRef.current({ lat: e.lngLat.lat, lon: e.lngLat.lng }) // pin mode
      const f = hitAt(e.point)
      tip.remove()
      if (!f) return onSelectRef.current(null)
      const center = (f.geometry as Point).coordinates as [number, number]
      if (isPhoto(f)) {
        const src = map.getSource('photos') as GeoJSONSource
        if (!f.properties.point_count) return onPhotoRef.current?.(f.properties.id as string)
        const id = f.properties.cluster_id as number
        void src.getClusterExpansionZoom(id).then((zoom) => {
          if (zoom <= PHOTO_CLUSTER_MAX && zoom > map.getZoom()) {
            map.easeTo({ center, zoom: zoom + 0.5 })
            return
          }
          // Can't split further (same spot): open the first; the viewer's arrows move through the rest.
          return src.getClusterLeaves(id, 1, 0).then(([leaf]) => leaf && onPhotoRef.current?.(leaf.properties!.id as string))
        })
        return
      }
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

  // Sources are missing while a new style loads; its style.load bumps styleGen and these run again.
  useEffect(() => {
    if (!styleGen) return
    const data: FeatureCollection = {
      type: 'FeatureCollection',
      features: destinations.map((d) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [d.lon, d.lat] },
        properties: { id: d.id, name: d.name, status: d.status, sacred: d.sacred },
      })),
    }
    ;(mapRef.current!.getSource('places') as GeoJSONSource | undefined)?.setData(data)
  }, [destinations, styleGen])

  useEffect(() => {
    if (!styleGen) return
    ;(mapRef.current!.getSource('photos') as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: (photos ?? []).map((p) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { id: p.id } })),
    })
  }, [photos, styleGen])

  // A route that grows by one stop (trip replay) draws its new segment; any other change is shown at once.
  const routeKey = JSON.stringify(route ?? [])
  const drawnRef = useRef<[number, number][]>([])
  useEffect(() => {
    if (!styleGen) return
    const map = mapRef.current!
    const coords = JSON.parse(routeKey) as [number, number][]
    const prev = drawnRef.current
    drawnRef.current = coords
    const draw = (line: [number, number][]) =>
      (map.getSource('route') as GeoJSONSource | undefined)?.setData({
        type: 'FeatureCollection',
        features: line.length > 1 ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: line }, properties: {} }] : [],
      })
    if (!extendsByOne(prev, coords) || reducedMotion()) return void draw(coords)
    const [from, to] = coords.slice(-2)
    const t0 = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - t0) / ROUTE_DRAW_MS)
      draw([...prev, [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]])
      if (t < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [routeKey, styleGen])

  // Persist the basemap choice and reload the style; style.load re-adds our layers in the matching palette.
  useEffect(() => {
    if (!ready || modeRef.current === mapStyle) return
    modeRef.current = mapStyle
    saveMapStyle(mapStyle)
    mapRef.current!.setStyle(STYLE_URL[mapStyle], { diff: false })
  }, [mapStyle, ready])

  // Planned places pulse: a ring grows and fades every 2.2 s. Static under reduced motion, and no frame loop
  // (which repaints the map continuously) when nothing is planned.
  const hasPlanned = destinations.some((d) => d.status === 'planned')
  useEffect(() => {
    if (!ready || !hasPlanned || reducedMotion()) return
    const map = mapRef.current!
    let frame = requestAnimationFrame(function tick(now) {
      const t = (now % 2200) / 2200
      if (map.getLayer('place-pulse')) {
        // absent while a new style loads
        map.setPaintProperty('place-pulse', 'circle-radius', 6 + t * 10)
        map.setPaintProperty('place-pulse', 'circle-stroke-opacity', 0.6 * (1 - t))
      }
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [ready, hasPlanned])

  useEffect(() => {
    if (styleGen && mapRef.current!.getLayer('place-selected')) mapRef.current!.setFilter('place-selected', ['==', ['get', 'id'], selectedId ?? ''])
  }, [selectedId, styleGen])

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

  // Closing a panel (homeSignal bumps) flies back out to the globe.
  useEffect(() => {
    if (ready && homeSignal) mapRef.current!.flyTo(CAMERA[viewRef.current])
  }, [homeSignal, ready])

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

  const picking = Boolean(onPickPoint)
  useEffect(() => {
    if (ready) mapRef.current!.getCanvas().style.cursor = picking ? 'crosshair' : ''
  }, [picking, ready])
  const pinCentre = () => {
    const c = mapRef.current!.getCenter()
    onPickPoint?.({ lat: c.lat, lon: c.lng })
  }

  const n = destinations.length
  const label = `Map of ${view === 'india' ? 'India' : 'the world'}, ${n} ${n === 1 ? 'place' : 'places'}`
  return (
    <div role="application" aria-label={label} className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" /> {/* maplibre CSS forces position: relative */}
      {picking && ready && (
        <>
          {/* Crosshair marks the centre, so keyboard users can pan (arrow keys) and pin without a pointer. */}
          <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 stroke-text" strokeWidth="1.5" fill="none">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 1v6M12 17v6M1 12h6M17 12h6" strokeLinecap="round" />
          </svg>
          <button
            type="button"
            onClick={pinCentre}
            className="chrome absolute bottom-24 left-1/2 z-10 -translate-x-1/2 rounded-lg px-4 py-2.5 text-sm font-medium text-text outline-none focus-visible:ring-2 focus-visible:ring-visited md:bottom-8"
          >
            Pin the centre
          </button>
        </>
      )}
      {styleSlot && createPortal(<MapStyleToggle value={mapStyle} onChange={setMapStyle} />, styleSlot)}
      {failed && <p className="absolute inset-x-0 top-28 text-center text-sm text-muted">Couldn't load the map. Check your connection.</p>}
      {bordersFailed && !failed && (
        <p role="status" className="absolute right-3 top-3 chrome rounded-lg px-3 py-1.5 text-xs text-muted">Country borders didn't load. Reload to try again.</p>
      )}
    </div>
  )
}
