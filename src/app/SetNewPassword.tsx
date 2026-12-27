import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

/** Shown after a password-reset link signs the user in: they choose a new password before entering the app. */
export default function SetNewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (password !== confirm) return setError("The two passwords don't match.")
    setBusy(true)
    setError(null)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setError(
          error.code === 'same_password' ? 'That is your current password. Choose a new one.'
          : error.code === 'weak_password' ? 'Choose a stronger password (at least 8 characters, not a common one).'
          : error.code === 'reauthentication_needed' ? 'This reset link has expired. Request a new one from the sign-in screen.'
          : error.message,
        )
        return setBusy(false)
      }
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  const field = 'mt-1.5 block w-full rounded-lg bg-surface px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--color-line)] text-text outline-none focus-visible:ring-2 focus-visible:ring-visited'
  return (
    <main className="grid h-full place-items-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm" aria-labelledby="new-pw-title">
        <h1 id="new-pw-title" className="font-display text-3xl">Choose a new password</h1>
        <p className="mt-2 text-sm text-muted">You opened a password reset link. Set a new password to finish.</p>
        <label className="mt-6 block text-sm">
          <span className="text-muted">New password (at least 8 characters)</span>
          <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </label>
        <label className="mt-4 block text-sm">
          <span className="text-muted">Type it again</span>
          <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-lg bg-text px-4 py-3 font-medium text-bg outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-visited focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-60"
        >
          {busy ? 'Saving…' : 'Save password'}
        </button>
        {error && <p role="alert" className="mt-4 text-sm text-wishlist">{error}</p>}
      </form>
    </main>
  )
}
