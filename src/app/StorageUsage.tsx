import { useQuery } from '@tanstack/react-query'
import { fetchAll } from '../lib/fetchAll'

// Supabase free plan: 1 GB of file storage for the whole project, shared by every user of this Stamped.
const FREE_PLAN_BYTES = 1024 ** 3
const WARN_AT = 0.8

const mb = (bytes: number) => (bytes / 1024 ** 2).toLocaleString(undefined, { maximumFractionDigits: bytes < 10 * 1024 ** 2 ? 1 : 0 })

/** Your photo originals' total size vs the free plan's storage cap. Previews (400/1600 px WebP) add a little on top. */
export default function StorageUsage() {
  // Key under ['photos'], so every upload or delete (which invalidates ['photos']) refreshes it.
  const usage = useQuery({
    queryKey: ['photos', 'storage'],
    queryFn: async () => {
      const rows = await fetchAll('photos', 'id, size_bytes', 'id')
      return { count: rows.length, bytes: rows.reduce((sum, r) => sum + ((r.size_bytes as number | null) ?? 0), 0) }
    },
  })
  const share = usage.data ? Math.min(1, usage.data.bytes / FREE_PLAN_BYTES) : 0

  return (
    <section aria-labelledby="storage" className="mt-6 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <h2 id="storage" className="text-sm font-medium text-muted">Photo storage</h2>
      {usage.isPending ? (
        <p className="mt-3 text-sm text-muted">Loading…</p>
      ) : usage.isError ? (
        <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't load storage use.</p>
      ) : (
        <>
          <p className="mt-3 text-sm text-text">
            <span className="font-display text-2xl tabular-nums">{mb(usage.data.bytes)} MB</span>
            <span className="text-muted"> in {usage.data.count} {usage.data.count === 1 ? 'photo' : 'photos'}, of 1,024 MB</span>
          </p>
          <div
            role="progressbar"
            aria-label="Photo storage used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(share * 100)}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-elevated"
          >
            <div className={`h-full rounded-full ${share >= WARN_AT ? 'bg-wishlist' : 'bg-visited'}`} style={{ width: `${Math.max(share * 100, share > 0 ? 1 : 0)}%` }} />
          </div>
          <p className="mt-3 text-xs text-muted">
            The free plan's 1 GB is shared by everyone using this Stamped, and previews take a little extra space. Uploads fail once it's full.
          </p>
          {share >= WARN_AT && (
            <p role="alert" className="mt-2 text-sm text-wishlist">
              Storage is {Math.round(share * 100)}% full. Download your data, then remove photos you don't need, or upgrade the Supabase plan.
            </p>
          )}
        </>
      )}
    </section>
  )
}
