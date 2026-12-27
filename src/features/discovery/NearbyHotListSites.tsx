import { useMemo } from 'react'
import { Link } from 'react-router'
import { nearbyUnvisitedCatalog } from '../../domain/discovery'
import { useCatalogLists, useLinkedDestinations } from '../hotlists/queries'

interface Props {
  lat: number
  lon: number
  maxKm?: number
}

/** Shows unvisited Hot List sites within maxKm of this destination to help plan multi-stop loops. */
export default function NearbyHotListSites({ lat, lon, maxKm = 100 }: Props) {
  const lists = useCatalogLists()
  const linked = useLinkedDestinations()

  const sites = useMemo(
    () => (lists.data && linked.data ? nearbyUnvisitedCatalog({ lat, lon }, lists.data, linked.data, { maxKm, limit: 5 }) : []),
    [lat, lon, lists.data, linked.data, maxKm],
  )

  if (sites.length === 0) return null

  return (
    <section aria-labelledby="nearby-hotlist-title" className="card mt-6 rounded-2xl p-6">
      <h2 id="nearby-hotlist-title" className="text-sm font-medium text-muted">
        Nearby Hot List sites you haven't visited
      </h2>
      <p className="mt-1 text-xs text-muted">Within {maxKm} km of this place.</p>
      <ul className="mt-4 divide-y divide-line">
        {sites.map((s) => (
          <li key={s.id} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <p className="font-medium text-sm text-text">{s.name}</p>
              <p className="mt-0.5 text-xs text-muted">
                {[s.region, s.countryCode].filter(Boolean).join(', ')}
                {' · '}
                {s.lists.map((l, i) => (
                  <span key={l.slug}>
                    {i > 0 && ', '}
                    <Link to={`/hot-lists/${l.slug}`} className="underline underline-offset-2 hover:text-text">
                      {l.name}
                    </Link>
                  </span>
                ))}
              </p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-elevated px-2.5 py-0.5 text-xs text-muted tabular-nums shadow-[inset_0_0_0_1px_var(--color-line)]">
              {Math.round(s.distanceKm)} km away
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
