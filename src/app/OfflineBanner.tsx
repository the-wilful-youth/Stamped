import { useSyncExternalStore } from 'react'
import { useOfflineStatus } from '../lib/offlineCache'

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

/** Says when places come from this device's offline copy. Bottom-centre, clear of the map's zoom buttons and legend. */
export default function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine)
  const cachedAt = useOfflineStatus()
  // Still shown while online if the last fetch fell back to the cache; the reconnect refetch clears it.
  if (online && cachedAt === null) return null
  const asOf = cachedAt === null ? null : new Date(cachedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <p role="status" className="chrome pointer-events-none absolute inset-x-12 bottom-2 z-10 mx-auto w-fit max-w-md rounded-lg px-3 py-1.5 text-center text-xs text-muted md:bottom-16">
      {asOf ? `Offline: showing your places as of ${asOf}. Map details may not load.` : "You're offline. Map details may not load."}
    </p>
  )
}
