import { distanceKm } from '../../domain/nearest'
import { useHomeBase } from '../settings/queries'

/** "1,234 km from home (straight-line)" under the place name; nothing until a home base is set in Settings. */
export default function FromHome({ lat, lon }: { lat: number; lon: number }) {
  const home = useHomeBase()
  if (!home.data) return null
  return (
    <p className="mt-1 text-xs text-muted">
      <span className="tabular-nums">{Math.round(distanceKm(home.data, { lat, lon })).toLocaleString('en-IN')} km</span> from home, straight-line
    </p>
  )
}
