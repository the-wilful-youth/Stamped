import { sortTimeline, timelineLabel } from '../../domain/timeline'
import { useLinkVisit, useVisitsOf, type TripVisit } from './queries'

const linkBtn = 'rounded text-xs text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60'

/** Real visits to this journey's places. Linking only sets visits.trip_id; dates always come from the visit itself. */
export default function TripVisits({ tripId, destinationIds }: { tripId: string; destinationIds: string[] }) {
  const visits = useVisitsOf(destinationIds)
  const link = useLinkVisit()
  if (destinationIds.length === 0) return <p className="mt-3 text-sm text-muted">Add stops to link your visits to them.</p>
  if (visits.isPending) return <p className="mt-3 text-sm text-muted">Loading…</p>
  if (visits.isError) return <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't load visits.</p>

  const sorted = sortTimeline(visits.data)
  const linked = sorted.filter((v) => v.tripId === tripId)
  const others = sorted.filter((v) => v.tripId !== tripId)

  const row = (v: TripVisit, action: string, to: string | null) => (
    <li key={v.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg bg-elevated px-3 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)]">
      <span className="w-28 shrink-0 text-muted tabular-nums">{timelineLabel(v)}</span>
      <span className="min-w-0 flex-1">{v.place.name}</span>
      {v.tripId && v.tripId !== tripId && <span className="text-xs text-muted">On another journey</span>}
      <button type="button" disabled={link.isPending} onClick={() => link.mutate({ visitId: v.id, tripId: to })} aria-label={`${action}: ${v.place.name}, ${timelineLabel(v)}`} className={linkBtn}>
        {action}
      </button>
    </li>
  )

  return (
    <>
      {linked.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No visits linked yet.</p>
      ) : (
        <ul className="mt-3 space-y-1.5">{linked.map((v) => row(v, 'Unlink', null))}</ul>
      )}
      {others.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer rounded text-sm text-muted outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
            Other visits to these places <span className="tabular-nums">({others.length})</span>
          </summary>
          <ul className="mt-2.5 space-y-1.5">{others.map((v) => row(v, 'Link to this journey', tripId))}</ul>
        </details>
      )}
      {link.isError && <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't save: {link.error.message}</p>}
    </>
  )
}
