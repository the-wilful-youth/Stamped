import { Suspense, lazy, useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Logo } from '../../app/Logo'
import { useTitle } from '../../app/legal'
import type { MapDestination } from '../../domain/types'
import { defaultView } from '../../lib/geo'
import { supabase } from '../../lib/supabase'
import { tripStatusLabel, type TripStatus } from '../trips/queries'
import { sectionTitle, tripDates } from '../trips/ui'

const ConstellationMap = lazy(() => import('../constellation/ConstellationMap'))

/** Exactly what get_shared_trip returns; nothing else of the owner's atlas is ever sent. */
interface SharedTrip {
  name: string
  status: TripStatus
  start_date: string | null
  end_date: string | null
  stops: { name: string; region: string | null; country_code: string; lat: number; lon: number; planned_date: string | null }[]
}

const link = 'rounded text-text underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-visited'

/** Public, signed in or out (AuthGate lets /share/... through): one journey, read-only, from a revocable link. */
export default function SharedTripPage() {
  const token = decodeURIComponent(window.location.pathname.slice('/share/'.length)).replace(/\/$/, '')
  const trip = useQuery({
    queryKey: ['shared-trip', token],
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_shared_trip', { p_token: token })
      if (error) throw error
      return data as SharedTrip | null
    },
  })
  useTitle(trip.data?.name ?? 'Shared journey')

  useEffect(() => {
    const meta = document.createElement('meta') // keep shared links out of search engines
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.append(meta)
    return () => meta.remove()
  }, [])

  const stops = useMemo(
    () => (trip.data?.stops ?? []).map((s, i): MapDestination => ({ id: String(i), name: s.name, region: s.region, countryCode: s.country_code, lat: s.lat, lon: s.lon, status: 'planned', sacred: false })),
    [trip.data],
  )
  const route = useMemo(() => stops.map((s): [number, number] => [s.lon, s.lat]), [stops])

  return (
    <main className="h-full overflow-auto">
      <article className="mx-auto max-w-3xl px-6 py-12 md:py-16">
        <Logo />
        {trip.isPending ? (
          <p className="mt-10 text-sm text-muted">Loading…</p>
        ) : trip.isError ? (
          <>
            <h1 className="mt-10 font-display text-4xl">Couldn't load this journey</h1>
            <p role="alert" className="mt-3 text-sm text-wishlist">Check your connection and try again.</p>
          </>
        ) : !trip.data ? (
          <>
            <h1 className="mt-10 font-display text-4xl">Link not available</h1>
            <p className="mt-3 text-sm text-muted">This link isn't valid or was turned off.</p>
          </>
        ) : (
          <>
            <header className="mt-10">
              <h1 className="font-display text-4xl break-words">{trip.data.name}</h1>
              <p className="mt-2 text-sm text-muted">{tripStatusLabel[trip.data.status]} · {tripDates(trip.data.start_date, trip.data.end_date)}</p>
            </header>

            {stops.length > 0 && (
              <div className="relative mt-8 aspect-[4/3] overflow-hidden rounded-2xl shadow-[inset_0_0_0_1px_var(--color-line)] sm:aspect-[16/9]">
                <Suspense fallback={<div className="size-full bg-surface" />}>
                  <ConstellationMap destinations={stops} view={defaultView(stops)} selectedId={null} onSelect={() => {}} pending={null} route={route} />
                </Suspense>
              </div>
            )}

            <section aria-labelledby="shared-stops-title" className="mt-10">
              <h2 id="shared-stops-title" className={sectionTitle}>Stops</h2>
              {trip.data.stops.length === 0 ? (
                <p className="mt-3 text-sm text-muted">No stops yet.</p>
              ) : (
                <ol className="mt-3 space-y-1.5">
                  {trip.data.stops.map((s, i) => (
                    <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-elevated px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--color-line)]">
                      <span aria-hidden className="w-5 text-right text-sm text-muted tabular-nums">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-lg leading-tight break-words">{s.name}</p>
                        <p className="text-xs text-muted">{[s.region, s.country_code].filter(Boolean).join(', ')}</p>
                      </div>
                      {s.planned_date && <p className="text-xs text-muted">Planned for {tripDates(s.planned_date, s.planned_date)}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        )}

        <footer className="mt-12 text-sm text-muted">
          Shared from Stamped, a private travel atlas. <a href="/privacy" className={link}>Privacy</a> · <a href="/" className={link}>Sign in</a>
        </footer>
      </article>
    </main>
  )
}
