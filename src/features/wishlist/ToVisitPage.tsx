import { useState } from 'react'
import { Link } from 'react-router'
import { useDestinations } from '../constellation/queries'
import { card, textLink } from '../destinations/ui'
import WishForm from './WishForm'
import { groupByPriority, priorityLabel } from './priority'
import { useWishEntries } from './queries'
import CircuitNudges from '../discovery/CircuitNudges'

export default function ToVisitPage() {
  const places = useDestinations()
  const wishes = useWishEntries()
  const [editingId, setEditingId] = useState<string | null>(null)

  // Only places still on the map and not yet visited; the view already hides archived ones.
  const byId = new Map((places.data ?? []).map((d) => [d.id, d]))
  const items = (wishes.data ?? []).flatMap((w) => {
    const d = byId.get(w.destinationId)
    return d && d.status !== 'visited' ? [{ ...w, ...d }] : []
  })
  const groups = groupByPriority(items)

  return (
    <div className="mx-auto max-w-2xl p-6 md:p-10">
      <h1 className="font-display text-4xl">To Visit</h1>
      {places.isPending || wishes.isPending ? (
        <p className="mt-8 text-sm text-muted">Loading…</p>
      ) : places.isError || wishes.isError ? (
        <p role="alert" className="mt-8 text-sm text-wishlist">Couldn't load your wishlist. Try reloading.</p>
      ) : groups.length === 0 ? (
        <div className={`mt-8 ${card}`}>
          <p className="text-sm font-medium text-text">Nothing on your wishlist yet</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Search for a place on <Link to="/" className={`${textLink} text-text`}>My Constellation</Link> and save it as Wishlist.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {groups.map((g) => (
            <section key={g.priority ?? 'unset'} aria-labelledby={`prio-${g.priority ?? 'unset'}`}>
              <h2 id={`prio-${g.priority ?? 'unset'}`} className="mb-3 flex items-baseline gap-2 border-b border-line pb-2 font-display text-xl">
                {g.priority ? `${priorityLabel(g.priority)} priority` : 'No priority set'}
                <span className="font-sans text-sm text-muted tabular-nums">{g.items.length}</span>
              </h2>
              <ul className="space-y-2">
                {g.items.map((w) => (
                  <li key={w.id} className="rounded-xl px-3 py-2.5 hover:bg-surface">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <Link to={`/places/${w.id}`} className="rounded font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-visited">
                        {w.name}
                      </Link>
                      {editingId !== w.id && (
                        <button type="button" onClick={() => setEditingId(w.id)} className={`${textLink} text-xs`}>
                          Edit<span className="sr-only"> priority and reason for {w.name}</span>
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-muted">
                      {[w.region, w.countryCode].filter(Boolean).join(', ')}
                      {w.status === 'planned' && ' · Planned'}
                      {w.sacred && ' · Sacred site'}
                    </p>
                    {editingId === w.id ? (
                      <div className="mt-3">
                        <WishForm destinationId={w.id} priority={w.priority} reason={w.reason} onDone={() => setEditingId(null)} />
                      </div>
                    ) : (
                      w.reason && <p className="mt-1 text-sm text-text">{w.reason}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <CircuitNudges />
    </div>
  )
}
