import { useState } from 'react'
import { supabase } from '../lib/supabase'
import type { ConfirmLink } from './authLinks'
import { RESET_FLAG } from './SignIn'

const COPY: Record<ConfirmLink['type'], { title: string; action: string }> = {
  email: { title: 'Confirm your email', action: 'Confirm email' },
  recovery: { title: 'Reset your password', action: 'Continue' },
  invite: { title: 'Accept your invitation', action: 'Continue' },
  email_change: { title: 'Confirm your new email', action: 'Confirm email' },
  magiclink: { title: 'Sign in', action: 'Sign in' },
}

/**
 * Landing page for emailed links. The token is only spent when the person presses the button, so
 * email scanners that open every link (common on university/work mail) can't use it up first.
 */
export default function ConfirmLinkPage({ link }: { link: ConfirmLink | 'invalid' }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(link === 'invalid' ? 'This link is incomplete. Copy the whole link from the email, or request a new one.' : null)
  const copy = link === 'invalid' ? COPY.email : COPY[link.type]

  const confirm = async () => {
    if (link === 'invalid') return
    setBusy(true)
    setError(null)
    try {
      const { error } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type })
      if (error) {
        setError(error.code === 'otp_expired' ? 'This link has expired or was already used. Go back and request a new one.' : error.message)
        return setBusy(false)
      }
      // Full reload: the session is saved, and the router starts fresh at the right page.
      window.location.replace(link.type === 'recovery' ? `/?${RESET_FLAG}=1` : '/')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <main className="grid h-full place-items-center p-6">
      <div className="w-full max-w-sm text-center">
        <h1 className="text-2xl font-semibold">{copy.title}</h1>
        {link !== 'invalid' && (
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            className="mt-8 w-full rounded-md bg-text px-4 py-3 font-medium text-bg outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-visited focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-60"
          >
            {busy ? 'Please wait…' : copy.action}
          </button>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-wishlist">{error}</p>}
        <button type="button" onClick={() => window.location.replace('/')} className="mt-6 rounded text-sm text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
          Back to sign in
        </button>
      </div>
    </main>
  )
}
