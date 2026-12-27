import type { DestinationStatus, MapDestination } from '../../domain/types'
import { statusLabel } from './labels'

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
    <div className="space-y-8 px-4 pb-24 pt-2 md:px-8">
      {order.map((status) => {
        const items = sorted.filter((d) => d.status === status)
        if (items.length === 0) return null
        return (
          <section key={status} aria-labelledby={`list-${status}`}>
            <h2 id={`list-${status}`} className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">
              {statusLabel[status]} <span className="font-normal">({items.length})</span>
            </h2>
            <ul className="space-y-1">
              {items.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(d.id)}
                    aria-current={d.id === selectedId ? 'true' : undefined}
                    className={`w-full rounded px-3 py-2 text-left outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-visited ${d.id === selectedId ? 'bg-surface font-semibold' : ''}`}
                  >
                    <span>{d.name}</span>
                    <span className="ml-2 text-sm text-muted">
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
