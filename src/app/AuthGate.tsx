import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { clearOfflineCache } from '../lib/offlineCache'
import { SessionContext } from './session'
import SetNewPassword from './SetNewPassword'
import SignIn, { RESET_FLAG } from './SignIn'
import ConfirmLinkPage from './ConfirmLinkPage'
import PageLoading from './PageLoading'
import PrivacyPage from './PrivacyPage'
import TermsPage from './TermsPage'
import SharedTripPage from '../features/share/SharedTripPage'
import SharedAtlasPage from '../features/share/SharedAtlasPage'
import { readConfirmLink, readUrlAuthError } from './authLinks'

/** Shows the sign-in screen until there is a session, then the app. */
export default function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [authError, setAuthError] = useState<string | null>(() => readUrlAuthError(new URL(window.location.href)))
  // Reset links return with ?reset=1. The PASSWORD_RECOVERY event alone can fire before we subscribe, so read the URL too.
  const [recovering, setRecovering] = useState(() => new URLSearchParams(window.location.search).has(RESET_FLAG))
  const [confirmLink] = useState(() => readConfirmLink(new URL(window.location.href)))
  const queryClient = useQueryClient()

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) setAuthError(error.message)
        // supabase-js removes ?code= once it has swapped it for a session, so a leftover one means the swap failed.
        // Common cause: a confirmation link opened in another browser (the email is still confirmed).
        else if (!data.session && new URLSearchParams(window.location.search).has('code'))
          setAuthError("That link couldn't sign you in here. If it was an email confirmation, your email is confirmed: sign in with your password below. If it was a password reset link, open it in the same browser you requested it from, or request a new one.")
        // No session means the reset link didn't work: drop the flag so a normal sign-in here isn't treated as a reset.
        if (!data.session && new URLSearchParams(window.location.search).has(RESET_FLAG)) {
          setRecovering(false)
          window.history.replaceState(window.history.state, '', window.location.pathname)
        }
        setSession(data.session)
      })
      .catch((err: unknown) => {
        setAuthError(err instanceof Error ? err.message : String(err))
        setSession(null)
      })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      // Drop the previous user's cached rows so the next person on this browser never sees them.
      if (event === 'SIGNED_OUT') {
        queryClient.clear()
        void clearOfflineCache()
      }
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (s) setAuthError(null)
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  // Public page: must open signed out (Google's consent screen links to it).
  if (window.location.pathname === '/privacy') return <PrivacyPage />
  if (window.location.pathname === '/terms') return <TermsPage />
  // Public read-only journey links (revocable tokens); never shows anything else of the owner's atlas.
  if (window.location.pathname.startsWith('/share/')) return <SharedTripPage />
  if (window.location.pathname.startsWith('/atlas/') || window.location.pathname.startsWith('/u/')) return <SharedAtlasPage /> // opt-in public atlas link
  if (confirmLink) return <ConfirmLinkPage link={confirmLink} />
  if (session === undefined) return <PageLoading />
  if (!session) return <SignIn initialError={authError} />
  if (recovering) {
    const done = () => {
      window.history.replaceState(window.history.state, '', window.location.pathname) // drop ?reset=1
      setRecovering(false)
    }
    return <SetNewPassword onDone={done} />
  }
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>
}
