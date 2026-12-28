import { useQuery } from '@tanstack/react-query'
import { geoMercator, geoPath } from 'd3-geo'
import type { FeatureCollection } from 'geojson'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import { canonicalState, INDIA_STATES, type IndiaState } from '../../domain/indiaStates'

const W = 400
const H = 440

/**
 * Static SVG via d3-geo rather than a second MapLibre map: 36 shapes with no pan/zoom or tiles need no WebGL context,
 * and SVG <title>s give hover names for free. Boundaries: public/geo/india-states.topo.json (see README, DataMeet CC BY 4.0).
 */
function useStatePaths() {
  return useQuery({
    queryKey: ['geo', 'india-states'],
    staleTime: Infinity,
    queryFn: async () => {
      const r = await fetch(`${import.meta.env.BASE_URL}geo/india-states.topo.json`)
      if (!r.ok) throw new Error(`Failed to load state boundaries (${r.status})`)
      const topo = (await r.json()) as Topology
      const fc = feature(topo, topo.objects.states as GeometryCollection) as unknown as FeatureCollection
      const path = geoPath(geoMercator().fitSize([W, H], fc))
      return fc.features.map((f) => ({ name: canonicalState(f.properties?.name as string) ?? (f.properties?.name as string), d: path(f) ?? '' }))
    },
  })
}

export default function StateMap({ visited, card, heading }: { visited: IndiaState[]; card: string; heading: string }) {
  const { data, isError } = useStatePaths()
  const seen = new Set<string>(visited)
  const remaining = INDIA_STATES.filter((s) => !seen.has(s))
  return (
    <section aria-labelledby="state-map" className={`mt-6 ${card}`}>
      <h2 id="state-map" className={heading}>States and union territories</h2>
      <p className="mt-1 text-sm text-text">
        <span className="tabular-nums">{visited.length}</span> of <span className="tabular-nums">{INDIA_STATES.length}</span> visited
      </p>
      <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <figure className="m-0">
          {isError ? (
            <p className="text-sm text-muted">Couldn't load the map. The lists show the same information.</p>
          ) : (
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Map of India with ${visited.length} of ${INDIA_STATES.length} states and union territories visited`} className="h-auto w-full">
              {data?.map((s) => (
                <path key={s.name} d={s.d} fill={seen.has(s.name) ? 'var(--color-visited)' : 'var(--color-elevated)'} stroke="var(--color-muted)" strokeOpacity={0.35} strokeWidth={0.5} strokeLinejoin="round">
                  <title>{`${s.name}: ${seen.has(s.name) ? 'visited' : 'not yet visited'}`}</title>
                </path>
              ))}
            </svg>
          )}
          <figcaption className="mt-2 text-[11px] text-muted">
            Boundaries: <a href="https://github.com/datameet/maps" className="underline underline-offset-2">DataMeet</a> (CC BY 4.0), as per Survey of India.
          </figcaption>
        </figure>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <h3 className="text-xs font-medium text-muted">Visited ({visited.length})</h3>
            {visited.length === 0 ? <p className="mt-2 text-muted">None yet</p> : (
              <ul className="mt-2 space-y-1 text-text">{visited.map((s) => <li key={s}>{s}</li>)}</ul>
            )}
          </div>
          <div>
            <h3 className="text-xs font-medium text-muted">Not yet ({remaining.length})</h3>
            <ul className="mt-2 space-y-1 text-muted">{remaining.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
      </div>
    </section>
  )
}
