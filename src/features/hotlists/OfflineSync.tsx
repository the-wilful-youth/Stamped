import { useContext, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { SessionContext } from '../../app/session'
import { useToast } from '../../app/toastContext'
import { sendCatalogPlace } from './queries'
import { flushQueue } from './visitQueue'

/**
 * Sends visits queued offline: on start, when the browser comes back online, and when the app is reopened
 * (patchy signal often never fires "online"). Renders nothing.
 */
export default function OfflineSync() {
  const userId = useContext(SessionContext)?.user.id
  const qc = useQueryClient()
  const toast = useToast()
  useEffect(() => {
    if (!userId) return
    const sync = () =>
      flushQueue(userId, sendCatalogPlace).then((sent) => {
        if (!sent) return
        void qc.invalidateQueries({ queryKey: ['destinations'] })
        void qc.invalidateQueries({ queryKey: ['collection-follows'] })
        toast({ text: sent === 1 ? 'Synced 1 visit saved offline.' : `Synced ${sent} visits saved offline.` })
      })
    const onVisible = () => document.visibilityState === 'visible' && void sync()
    void sync()
    window.addEventListener('online', sync)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('online', sync)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [userId, qc, toast])
  return null
}
