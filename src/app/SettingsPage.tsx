import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { supabase } from '../lib/supabase'
import { useSession } from './session'
import ExportSection from '../features/stats/ExportSection'
import DeleteAccount from './DeleteAccount'
import StorageUsage from './StorageUsage'
import PhotoStorageSettings from './PhotoStorageSettings'
import ImportSection from '../features/import/ImportSection'
import RemovedPlaces from '../features/restore/RemovedPlaces'
import AtlasShare from '../features/share/AtlasShare'
import { useMapViewPref, useSetMapViewPref, type MapViewPref } from '../features/settings/queries'
import HomeBaseSettings from '../features/settings/HomeBaseSettings'

const viewOptions: { value: MapViewPref; label: string; hint: string }[] = [
  { value: 'india', label: 'India', hint: 'Always open on India.' },
  { value: 'world', label: 'World', hint: 'Always open on the whole world.' },
  { value: 'auto', label: 'Fit to my places', hint: 'India, or World once you have places abroad.' },
]

export default function SettingsPage() {
  // /settings#export (from the backup reminder) scrolls to that section; the router doesn't do hash scrolling itself.
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [hash])
  const session = useSession()
  const [error, setError] = useState<string | null>(null)
  const email = session.user.email ?? 'Signed in'
  const initial = email.slice(0, 1).toUpperCase()
  const pref = useMapViewPref()
  const setPref = useSetMapViewPref()
  const provider = session.user.app_metadata?.provider === 'google' ? 'Google' : 'Email'

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) setError(error.message)
  }

  return (
    <div className="mx-auto max-w-2xl p-6 md:p-10">
      <h1 className="font-display text-4xl">Settings</h1>
      <section aria-labelledby="account" className="mt-8 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
        <h2 id="account" className="text-sm font-medium text-muted">Account</h2>
        <div className="mt-4 flex items-center gap-3.5">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-elevated font-display text-lg text-visited shadow-[inset_0_0_0_1px_var(--color-line)]">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-text">{email}</p>
            <p className="text-xs text-muted">Signed in with {provider}</p>
          </div>
        </div>
        <div className="mt-6 border-t border-line pt-4">
          <button type="button" onClick={signOut} className="rounded-lg bg-elevated px-3.5 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors">
            Sign out
          </button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't sign out: {error}</p>}
      </section>

      <section aria-labelledby="map-view" className="mt-6 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
        <fieldset disabled={pref.isPending || setPref.isPending}>
          <legend id="map-view" className="text-sm font-medium text-muted">Starting map view</legend>
          <div className="mt-4 space-y-1.5">
            {viewOptions.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-white/[0.04] has-[:checked]:bg-elevated has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-line)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-visited">
                <input
                  type="radio"
                  name="map-view"
                  value={o.value}
                  checked={(pref.data ?? 'auto') === o.value}
                  onChange={() => setPref.mutate(o.value)}
                  className="mt-0.5 accent-[var(--color-visited)] outline-none"
                />
                <span>
                  <span className="block text-sm text-text">{o.label}</span>
                  <span className="block text-xs text-muted">{o.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {pref.isError && <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't load your preference. Showing the default.</p>}
        {setPref.isError && <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't save: {setPref.error.message}</p>}
      </section>

      <AtlasShare />

      <HomeBaseSettings />

      <StorageUsage />

      <PhotoStorageSettings />

      <ImportSection />

      <RemovedPlaces />

      <div className="mt-6">
        <ExportSection />
      </div>

      <DeleteAccount userId={session.user.id} />

      <p className="mt-8 text-center text-xs text-muted">
        <a href="/privacy" className="rounded underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">Privacy</a>{' · '}
        <a href="/terms" className="rounded underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">Terms</a>
      </p>
    </div>
  )
}
