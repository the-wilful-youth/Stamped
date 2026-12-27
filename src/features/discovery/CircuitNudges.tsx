import { useMemo } from 'react'
import { Link } from 'react-router'
import { circuitNudges } from '../../domain/discovery'
import { useCatalogLists, useLinkedDestinations } from '../hotlists/queries'
import Progress from '../hotlists/Progress'

/** Surfaces Hot Lists that the user has started but not finished, sorted by fewest stops left. */
export default function CircuitNudges({ limit = 3 }: { limit?: number }) {
  const lists = useCatalogLists()
  const linked = useLinkedDestinations()

  const nudges = useMemo(
    () => (lists.data && linked.data ? circuitNudges(lists.data, linked.data, limit) : []),
    [lists.data, linked.data, limit],
  )

  if (nudges.length === 0) return null

  return (
    <section aria-labelledby="circuit-nudges" className="card mt-6 rounded-2xl p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="circuit-nudges" className="text-sm font-medium text-muted">Complete a circuit</h2>
        <Link to="/hot-lists?tab=hot-lists" className="rounded text-xs text-muted underline underline-offset-4 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
          All Hot Lists
        </Link>
      </div>
      <ul className="mt-4 divide-y divide-line">
        {nudges.map((n) => (
          <li key={n.id} className="py-3.5 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Link to={`/hot-lists/${n.slug}`} className="inline-flex items-center gap-2 rounded font-display text-lg outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-visited">
                <span aria-hidden className={`size-1.5 shrink-0 ${n.kind === 'sacred' ? 'rotate-45 bg-sacred' : 'rounded-full bg-visited'}`} />
                {n.name}
              </Link>
              <span className="text-xs font-medium text-sacred tabular-nums">
                {n.remainingCount} {n.remainingCount === 1 ? 'stop' : 'stops'} left
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Next: {n.nextStops.map((s) => (s.region ? `${s.name} (${s.region})` : s.name)).join(' · ')}
            </p>
            <div className="mt-2.5 max-w-xs">
              <Progress visited={n.visited} total={n.total} label={`${n.name} progress`} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
