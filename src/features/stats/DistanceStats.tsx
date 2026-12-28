import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { furthestFrom, type Highest } from '../../domain/travelStats'
import { useDestinations } from '../constellation/queries'
import { useHomeBase } from '../settings/queries'

const n = (x: number) => Math.round(x).toLocaleString('en-IN')

function Tile({ value, label, children }: { value: string; label: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <p className="font-display text-4xl tabular-nums">{value}</p>
      <p className="mt-1 text-sm font-medium text-text">{label}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{children}</p>
    </div>
  )
}

/** Highest place visited (catalogue elevations) and furthest visited place from the private home base. */
export default function DistanceStats({ highest }: { highest: Highest | null }) {
  const destinations = useDestinations()
  const home = useHomeBase()
  const far = home.data && destinations.data ? furthestFrom(home.data, destinations.data.filter((d) => d.status === 'visited')) : null
  return (
    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Tile value={highest ? `${n(highest.elevationM)} m` : '—'} label="Highest place visited">
        {highest ? `${highest.name}. ` : ''}Above sea level, from Hot List sites with a sourced elevation. Places you added yourself have none.
      </Tile>
      <Tile value={far ? `${n(far.km)} km` : '—'} label="Furthest from home">
        {far ? `${far.place.name}, straight-line (not road distance) from ${home.data!.name}.` : home.data ? 'No visited places yet.' : (
          <>Set a home base in <Link to="/settings" className="rounded text-text underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited">Settings</Link> to see this. It stays private.</>
        )}
      </Tile>
    </div>
  )
}
