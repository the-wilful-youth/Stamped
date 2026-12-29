import { Suspense, lazy, useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Logo } from '../../app/Logo'
import { useTitle } from '../../app/legal'
import type { MapDestination } from '../../domain/types'
import { defaultView } from '../../lib/geo'
import { supabase } from '../../lib/supabase'
import { sectionTitle } from '../trips/ui'

const ConstellationMap = lazy(() => import('../constellation/ConstellationMap'))

/** Exactly what get_shared_atlas returns; nothing else of the owner's atlas is ever sent. */
interface SharedAtlas {
  pins: { name: string; region: string | null; country_code: string; lat: number; lon: number }[]
  lists: { name: string; visited: number; total: number }[]
}

const link = 'rounded text-text underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited'
const pct = (l: { visited: number; total: number }) => (l.total ? Math.round((l.visited / l.total) * 100) : 0)

/** Public, signed in or out (AuthGate lets /atlas/... through): someone's visited pins and Hot List completion, read-only. */
export default function SharedAtlasPage() {
  const path = window.location.pathname
  // /atlas/<secret token> or /u/<custom handle>; both return the same shape, or null.
  const handle = path.startsWith('/u/') ? decodeURIComponent(path.slice('/u/'.length)).replace(/\/$/, '') : null
  const token = handle ? null : decodeURIComponent(path.slice('/atlas/'.length)).replace(/\/$/, '')
  const atlas = useQuery({
    queryKey: ['shared-atlas', handle, token],
    retry: false,
    queryFn: async () => {
      const { data, error } = handle ? await supabase.rpc('get_public_atlas', { p_handle: handle }) : await supabase.rpc('get_shared_atlas', { p_token: token })
      if (error) throw error
      return data as SharedAtlas | null
    },
  })
  useTitle(handle ? `${handle}'s atlas` : 'Shared atlas')

  useEffect(() => {
    const meta = document.createElement('meta') // keep shared links out of search engines
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.append(meta)
    return () => meta.remove()
  }, [])

  const pins = useMemo(
    () => (atlas.data?.pins ?? []).map((p, i): MapDestination => ({ id: String(i), name: p.name, region: p.region, countryCode: p.country_code, lat: p.lat, lon: p.lon, status: 'visited', sacred: false })),
    [atlas.data],
  )

  return (
    <main className="h-full overflow-auto">
      <article className="mx-auto max-w-3xl px-6 py-12 md:py-16">
        <Logo />
        {atlas.isPending ? (
          <p className="mt-10 text-sm text-muted">Loading…</p>
        ) : atlas.isError ? (
          <>
            <h1 className="mt-10 font-display text-4xl">Couldn't load this atlas</h1>
            <p role="alert" className="mt-3 text-sm text-wishlist">Check your connection and try again.</p>
          </>
        ) : !atlas.data ? (
          <>
            <h1 className="mt-10 font-display text-4xl">Link not available</h1>
            <p className="mt-3 text-sm text-muted">This link isn't valid or was turned off.</p>
          </>
        ) : (
          <>
            <header className="mt-10">
              <h1 className="font-display text-4xl break-words">{handle ? `${handle}'s atlas` : 'A shared atlas'}</h1>
              <p className="mt-2 text-sm text-muted">{pins.length === 1 ? '1 place visited' : `${pins.length} places visited`}</p>
            </header>

            {pins.length > 0 && (
              <div className="relative mt-8 aspect-[4/3] overflow-hidden rounded-2xl shadow-[inset_0_0_0_1px_var(--color-line)] sm:aspect-[16/9]">
                <Suspense fallback={<div className="size-full bg-surface" />}>
                  <ConstellationMap destinations={pins} view={defaultView(pins)} selectedId={null} onSelect={() => {}} pending={null} />
                </Suspense>
              </div>
            )}

            {atlas.data.lists.length > 0 && (
              <section aria-labelledby="shared-lists-title" className="mt-10">
                <h2 id="shared-lists-title" className={sectionTitle}>Hot List progress</h2>
                <ul className="mt-3 space-y-2.5">
                  {atlas.data.lists.map((l) => (
                    <li key={l.name}>
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="min-w-0 break-words">{l.name}</span>
                        <span className="shrink-0 text-muted tabular-nums">{l.visited} of {l.total} · {pct(l)}%</span>
                      </div>
                      <div role="progressbar" aria-label={l.name} aria-valuemin={0} aria-valuemax={l.total} aria-valuenow={l.visited} className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-elevated">
                        <div className="h-full rounded-full bg-sacred" style={{ width: `${pct(l)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        <footer className="mt-12 text-sm text-muted">
          Shared from Stamped, a private travel atlas. <a href="/privacy" className={link}>Privacy</a> · <a href="/" className={link}>Sign in</a>
        </footer>
      </article>
    </main>
  )
}
