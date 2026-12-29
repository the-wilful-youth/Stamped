import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useSession } from './session'
import { shouldRemind } from './remindRule'

async function count(table: 'destinations' | 'photos') {
  let q = supabase.from(table).select('*', { count: 'exact', head: true })
  // Removing a place archives it; only places still on the map count as something worth backing up.
  if (table === 'destinations') q = q.is('archived_at', null)
  const { count, error } = await q
  if (error) throw error
  return count ?? 0
}

/**
 * Nudges the user to download a copy of their atlas. Fixed to the bottom-right, raised above the map legend
 * (bottom-right) and clear of the zoom/attribution controls (bottom-left); on phones it also clears the bottom nav.
 */
export default function BackupReminder() {
  const userId = useSession().user.id
  const key = `stamped:backup-reminder-dismissed:${userId}`
  const [dismissedAt, setDismissedAt] = useState(() => localStorage.getItem(key))
  const [now] = useState(() => new Date()) // per mount is precise enough for a 180-day rule
  // Not on the map page: its bottom edge already holds the legend, map controls and "Pin the centre".
  const onMap = useLocation().pathname === '/'
  const { data } = useQuery({
    queryKey: ['last-export'],
    queryFn: async () => {
      const [places, photos, profile] = await Promise.all([
        count('destinations'),
        count('photos'),
        supabase.from('profiles').select('last_export_at').maybeSingle(),
      ])
      // A reminder isn't worth an error message: if the profile can't be read, stay quiet.
      if (profile.error) return null
      return { places, photos, lastExportAt: (profile.data?.last_export_at as string | null | undefined) ?? null }
    },
    staleTime: 60 * 60 * 1000,
    retry: false,
  })

  if (onMap || !data || !shouldRemind({ ...data, dismissedAt, now })) return null

  const dismiss = () => {
    const at = new Date().toISOString()
    localStorage.setItem(key, at)
    setDismissedAt(at)
  }

  return (
    <aside
      aria-label="Backup reminder"
      className="chrome fixed bottom-36 left-3 right-3 z-10 rounded-xl p-4 text-sm md:bottom-16 md:left-auto md:right-5 md:w-80 print:hidden"
    >
      <p className="text-text">It's been a while since you downloaded a copy of your atlas.</p>
      <div className="mt-3 flex items-center gap-2">
        <Link to="/settings#export" onClick={dismiss} className="rounded-lg bg-elevated px-3 py-1.5 shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors">
          Download my data
        </Link>
        <button type="button" onClick={dismiss} className="rounded-lg px-3 py-1.5 text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
          Not now
        </button>
      </div>
    </aside>
  )
}
