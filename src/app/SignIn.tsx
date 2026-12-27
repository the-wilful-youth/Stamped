import { useState, type FormEvent } from 'react'
import type { AuthError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { Logo } from './Logo'
import { useTitle } from './legal'

type Mode = 'signin' | 'signup' | 'reset'

/** Query flag on the reset link's return URL, so AuthGate knows to ask for a new password. */
export const RESET_FLAG = 'reset'

// Supabase error codes → plain words. Anything else shows Supabase's own message.
const FRIENDLY: Record<string, string> = {
  invalid_credentials: 'Wrong email or password.',
  email_not_confirmed: 'Confirm your email first: open the link we sent you, then sign in. No email, or the link expired? Resend it below.',
  user_already_exists: 'An account with this email already exists. Sign in instead.',
  weak_password: 'Choose a stronger password (at least 8 characters, not a common one).',
  over_email_send_rate_limit: 'Too many emails sent. Wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  email_provider_disabled: 'Email sign-in is turned off for this app. Use Google, or enable Email in Supabase.',
  signup_disabled: 'New sign-ups are turned off for this app.',
}
const describe = (e: AuthError | Error) => ('code' in e && e.code && FRIENDLY[e.code]) || e.message

export default function SignIn({ initialError }: { initialError: string | null }) {
  useTitle(null)
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState<'google' | 'email' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [unconfirmed, setUnconfirmed] = useState(false) // last sign-in failed because the email isn't confirmed
  const shownError = error ?? (notice ? null : initialError)

  const fail = (err: unknown) => {
    setUnconfirmed(err instanceof Error && 'code' in err && err.code === 'email_not_confirmed')
    setError(err instanceof Error ? describe(err) : String(err))
    setBusy(null)
  }

  const google = async () => {
    setBusy('google')
    setError(null)
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
      // On success the browser navigates to Google; we only get here on failure.
      if (error) fail(error)
    } catch (err) {
      fail(err)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy('email')
    setError(null)
    setNotice(null)
    try {
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/?${RESET_FLAG}=1` })
        if (error) return fail(error)
        // Same message either way, so it doesn't reveal which emails have accounts.
        setNotice(`If ${email} has an account, we've sent it a password reset link. Open it in this browser.`)
        setMode('signin')
      } else if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) return fail(error)
        // Success: AuthGate sees the new session and swaps in the app.
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
        if (error) return fail(error)
        if (!data.session) {
          // Email confirmation is on. Same message whether or not the address was already registered, so it doesn't reveal who has an account.
          setNotice(`If ${email} is new here, we've sent it a confirmation link. Open it, then sign in.`)
          setMode('signin')
          setPassword('')
        }
      }
      setBusy(null)
    } catch (err) {
      fail(err)
    }
  }

  const resend = async () => {
    setBusy('email')
    setError(null)
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: window.location.origin } })
      if (error) return fail(error)
      setUnconfirmed(false)
      setNotice(`We've sent a new confirmation link to ${email}. Open the newest email; older links stop working.`)
      setBusy(null)
    } catch (err) {
      fail(err)
    }
  }

  const switchMode = (m: Mode) => {
    setMode(m)
    setError(null)
    setUnconfirmed(false)
    setNotice(null)
  }

  const field = 'mt-1.5 block w-full rounded-lg bg-surface px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--color-line)] text-text outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-visited'
  const signingUp = mode === 'signup'
  const resetting = mode === 'reset'

  return (
    <main className="grid h-full place-items-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <h1 className="sr-only">Stamped</h1>
          <Logo size="lg" />
          <p className="mt-3 text-balance text-muted">Your private atlas of places you've been and want to go.</p>
        </div>

        <button
          type="button"
          onClick={google}
          disabled={busy !== null}
          className="mt-10 w-full rounded-lg bg-text px-4 py-3 font-medium text-bg outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-visited focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-60"
        >
          {busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
        </button>

        <p className="my-6 flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
          or use email
        </p>

        <form onSubmit={submit} aria-labelledby="email-form-title">
          <h2 id="email-form-title" className={resetting ? 'text-lg font-medium' : 'sr-only'}>
            {resetting ? 'Reset your password' : signingUp ? 'Create an account' : 'Sign in with email'}
          </h2>
          {resetting && <p className="mb-4 mt-1 text-sm text-muted">Enter your account's email and we'll send you a link to choose a new password.</p>}
          <label className="block text-sm">
            <span className="text-muted">Email</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          </label>
          {!resetting && (
            <label className="mt-4 block text-sm">
              <span className="text-muted">Password{signingUp && ' (at least 8 characters)'}</span>
              <input
                type="password"
                required
                minLength={signingUp ? 8 : undefined}
                autoComplete={signingUp ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={field}
              />
            </label>
          )}
          {mode === 'signin' && (
            <button type="button" onClick={() => switchMode('reset')} className="mt-2 rounded text-sm text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
              Forgot password?
            </button>
          )}
          <button
            type="submit"
            disabled={busy !== null}
            className="mt-6 w-full rounded-lg bg-elevated px-4 py-3 font-medium text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60"
          >
            {busy === 'email' ? 'Please wait…' : resetting ? 'Send reset link' : signingUp ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          {signingUp || resetting ? (resetting ? 'Remembered it? ' : 'Already have an account? ') : 'New here? '}
          <button type="button" onClick={() => switchMode(signingUp || resetting ? 'signin' : 'signup')} className="rounded text-text underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited">
            {signingUp || resetting ? 'Sign in' : 'Create an account'}
          </button>
        </p>

        <div aria-live="polite">
          {notice && <p className="mt-4 rounded-lg bg-surface p-3 text-sm text-visited shadow-[inset_0_0_0_1px_var(--color-line)]">{notice}</p>}
          {shownError && <p role="alert" className="mt-4 text-sm text-wishlist">{shownError}</p>}
          {unconfirmed && (
            <button type="button" onClick={resend} disabled={busy !== null} className="mt-2 rounded text-sm text-text underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60">
              Resend confirmation email
            </button>
          )}
        </div>
        <p className="mt-6 text-center text-xs text-muted">
          Private by default: only you see your places unless you share a journey.{' '}
          <a href="/privacy" className="rounded underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">Privacy</a>{' · '}
          <a href="/terms" className="rounded underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">Terms</a>
        </p>
      </div>
    </main>
  )
}
