import type { DestinationStatus, MapDestination } from '../../domain/types'
import { statusDot, statusLabel } from './labels'

const order: DestinationStatus[] = ['visited', 'planned', 'wishlist']

interface Props {
  destinations: MapDestination[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export default function DestinationList({ destinations, selectedId, onSelect }: Props) {
  if (destinations.length === 0) return <p className="p-6 text-muted">No destinations match these filters.</p>
  const sorted = [...destinations].sort((a, b) => a.name.localeCompare(b.name))
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 pb-24 pt-2 md:px-8">
      {order.map((status) => {
        const items = sorted.filter((d) => d.status === status)
        if (items.length === 0) return null
        return (
          <section key={status} aria-labelledby={`list-${status}`}>
            <h2 id={`list-${status}`} className="mb-3 flex items-baseline gap-2 border-b border-line pb-2 font-display text-xl">
              <span aria-hidden className={`size-2 -translate-y-0.5 self-center rounded-full ${statusDot[status]}`} />
              {statusLabel[status]} <span className="font-sans text-sm text-muted tabular-nums">{items.length}</span>
            </h2>
            <ul className="space-y-0.5">
              {items.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(d.id)}
                    aria-current={d.id === selectedId ? 'true' : undefined}
                    className={`flex w-full flex-wrap items-baseline gap-x-3 rounded-lg px-3 py-2.5 text-left outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-visited ${d.id === selectedId ? 'bg-surface font-medium shadow-[inset_0_0_0_1px_var(--color-line)]' : ''}`}
                  >
                    <span>{d.name}</span>
                    <span className="text-sm text-muted">
                      {[d.region, d.countryCode].filter(Boolean).join(', ')} · {statusLabel[d.status]}
                      {d.sacred && ' · Sacred site'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
