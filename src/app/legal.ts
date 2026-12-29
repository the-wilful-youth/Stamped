import { useEffect } from 'react'

// Set this before publishing: Google's OAuth consent screen and visitors need a way to reach you.
// The Contact sections of /privacy and /terms stay hidden while it's empty.
export const CONTACT_EMAIL = 'contact@thewilfulyouth.dev'
export const LEGAL_UPDATED = '30 December 2026'

/** Sets the browser tab title, e.g. "Journeys · Stamped". */
export function useTitle(title: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · Stamped` : 'Stamped: your private travel atlas'
  }, [title])
}
