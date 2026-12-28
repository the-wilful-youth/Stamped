import PlaceSearch from '../constellation/PlaceSearch'
import { useHomeBase, useSetHomeBase } from './queries'

const button = 'rounded-lg bg-elevated px-3.5 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors disabled:opacity-60'

/** Private home city for distance-from-home stats. Stored on the owner-only profile; never shown on shared pages. */
export default function HomeBaseSettings() {
  const home = useHomeBase()
  const setHome = useSetHomeBase()
  return (
    <section aria-labelledby="home-base" className="mt-6 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <h2 id="home-base" className="text-sm font-medium text-muted">Home base</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted">Used for distance from home on each place and in Statistics. Private: never shown on shared links.</p>
      {home.data && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-text">{home.data.name}</p>
          <button type="button" onClick={() => setHome.mutate(null)} disabled={setHome.isPending} className={button}>
            Remove
          </button>
        </div>
      )}
      <div className="mt-4">
        <PlaceSearch label={home.data ? 'Change home city' : 'Search your home city'} onPick={(p) => setHome.mutate({ name: p.name, lat: p.lat, lon: p.lon })} />
      </div>
      {home.isError && <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't load your home base.</p>}
      {setHome.isError && <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't save: {setHome.error.message}</p>}
    </section>
  )
}
