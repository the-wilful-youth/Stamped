import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useSession } from './session'

export default function SettingsPage() {
  const session = useSession()
  const [error, setError] = useState<string | null>(null)

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) setError(error.message)
  }

  return (
    <div className="p-6 md:p-10">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <section aria-labelledby="account" className="mt-6 max-w-md rounded-lg bg-surface p-5">
        <h2 id="account" className="font-medium">Account</h2>
        <p className="mt-1 text-sm text-muted">Signed in as {session.user.email}</p>
        <button type="button" onClick={signOut} className="mt-4 rounded-md bg-elevated px-3 py-2 text-sm outline-none hover:bg-bg focus-visible:ring-2 focus-visible:ring-visited">
          Sign out
        </button>
        {error && <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't sign out: {error}</p>}
      </section>
    </div>
  )
}
