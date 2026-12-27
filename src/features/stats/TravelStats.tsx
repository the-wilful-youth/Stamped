import { useQuery } from '@tanstack/react-query'
import { extremes, journeyKm, longestMonthStreak } from '../../domain/travelStats'
import { useDestinations } from '../constellation/queries'
import { useVisitsOf } from '../trips/queries'
import { fetchAll } from '../../lib/fetchAll'

type Row = Record<string, unknown>
type StopRow = { position: number; id: string; destinations: { lat: number; lon: number } | null }

/** Stops of every completed, non-archived trip, each in trip order. Under ['trips'] so any trip write refreshes it. */
function useCompletedTripStops() {
  return useQuery({
    queryKey: ['trips', 'completed-stops'],
    queryFn: async ({ signal }) => {
      const rows = await fetchAll('trips', 'id, trip_destinations(id, position, destinations(lat, lon))', 'id', signal, (q) =>
        q.is('archived_at', null).eq('status', 'completed'),
      )
      return rows.map((r: Row) =>
        [...(r.trip_destinations as StopRow[])]
          .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
          .flatMap((s) => (s.destinations ? [s.destinations] : [])),
      )
    },
  })
}

const coord = (p: { lat: number; lon: number }) =>
  `${Math.abs(p.lat).toFixed(2)}°${p.lat >= 0 ? 'N' : 'S'}, ${Math.abs(p.lon).toFixed(2)}°${p.lon >= 0 ? 'E' : 'W'}`
const month = (ym: string) => new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${ym}-01T00:00:00Z`))

function Tile({ value, label, definition }: { value: string; label: string; definition: string }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <p className="font-display text-4xl tabular-nums">{value}</p>
      <p className="mt-1 text-sm font-medium text-text">{label}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{definition}</p>
    </div>
  )
}

export default function TravelStats() {
  const destinations = useDestinations()
  const visits = useVisitsOf()
  const trips = useCompletedTripStops()

  if (destinations.isPending || visits.isPending || trips.isPending) return null
  if (destinations.isError || visits.isError || trips.isError)
    return <p role="alert" className="mt-6 text-sm text-wishlist">Couldn't load travel stats. Try reloading.</p>

  const ext = extremes(destinations.data.filter((d) => d.status === 'visited'))
  const km = journeyKm(trips.data)
  const streak = longestMonthStreak(visits.data)

  return (
    <section aria-labelledby="travel" className="mt-6">
      <h2 id="travel" className="text-sm font-medium text-muted">Distance and reach</h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Tile
          value={`${Math.round(km).toLocaleString('en-IN')} km`}
          label="Journey distance"
          definition={`Straight-line, not road distance: stop to stop, in order, across your ${trips.data.length.toLocaleString('en-IN')} completed trips. Planned, ongoing and archived trips aren't counted.`}
        />
        <Tile
          value={streak ? `${streak.months} ${streak.months === 1 ? 'month' : 'months'}` : '0 months'}
          label="Longest travel streak"
          definition={`${streak ? `${month(streak.from)} to ${month(streak.to)}. ` : ''}Consecutive calendar months with at least one visit. Only visits dated to a day or month count; year-only and undated ones can't be placed in a month.`}
        />
      </div>
      <div className="mt-3 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
        <h3 className="text-sm font-medium text-muted">Furthest points</h3>
        <p className="mt-1 text-xs text-muted">The places you've visited furthest in each direction. Planned and wishlist places don't count.</p>
        {ext ? (
          <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            {(
              [
                ['Northernmost', ext.north],
                ['Southernmost', ext.south],
                ['Easternmost', ext.east],
                ['Westernmost', ext.west],
              ] as const
            ).map(([label, p]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-0.5 text-text">
                  {p.name} <span className="text-xs tabular-nums text-muted">{coord(p)}</span>
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-4 text-sm text-muted">No visited places yet.</p>
        )}
      </div>
    </section>
  )
}
