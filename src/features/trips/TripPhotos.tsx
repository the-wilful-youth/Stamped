import { useMemo } from 'react'
import { photosInTrip } from '../../domain/tripPhotos'
import { photoPath, usePhotos, useSignedUrls } from '../memories/queries'
import { useLinkTripPhotos, useTripPhotoIds, type Trip } from './queries'
import { quietBtn } from './ui'

const SHOWN = 12
const linkBtn = 'rounded text-xs text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60'

/** Photos taken on this journey's dates that aren't linked to it; each linked only on a click. */
export default function TripPhotos({ trip }: { trip: Trip }) {
  const photos = usePhotos()
  const linked = useTripPhotoIds(trip.id)
  const link = useLinkTripPhotos(trip.id)
  const suggested = useMemo(
    () => (linked.data ? photosInTrip(photos.data ?? [], trip.startDate, trip.endDate, linked.data).slice(0, SHOWN) : []),
    [photos.data, linked.data, trip.startDate, trip.endDate],
  )
  const urls = useSignedUrls(suggested.map((p) => photoPath(p, '400')))

  if (!trip.startDate || !trip.endDate) return <p className="mt-3 text-sm text-muted">Add a start and end date to see photos taken on this journey.</p>
  if (photos.isPending || linked.isPending) return <p className="mt-3 text-sm text-muted">Loading…</p>
  if (photos.isError || linked.isError) return <p role="alert" className="mt-3 text-sm text-wishlist">Couldn't load photos.</p>

  const count = linked.data.size
  return (
    <>
      <p className="mt-1 text-xs text-muted">
        {count > 0 ? `${count} ${count === 1 ? 'photo' : 'photos'} linked. ` : ''}Dates are read in this device's time zone.
      </p>
      {suggested.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No other photos from these dates.</p>
      ) : (
        <>
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {suggested.map((p) => {
              const url = urls.data?.get(photoPath(p, '400'))
              const label = p.originalName ?? 'Photo'
              return (
                <li key={p.id} className="space-y-1.5">
                  <div className="aspect-square overflow-hidden rounded-lg bg-elevated shadow-[inset_0_0_0_1px_var(--color-line)]">
                    {url ? <img src={url} alt={p.caption ?? label} loading="lazy" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-xs text-muted">No preview</span>}
                  </div>
                  <button type="button" disabled={link.isPending} onClick={() => link.mutate([p.id])} aria-label={`Link ${label} to this journey`} className={linkBtn}>
                    Link to this trip
                  </button>
                </li>
              )
            })}
          </ul>
          {suggested.length > 1 && (
            <button type="button" disabled={link.isPending} onClick={() => link.mutate(suggested.map((p) => p.id))} className={`${quietBtn} mt-3`}>
              Link all {suggested.length}
            </button>
          )}
        </>
      )}
      {link.isError && <p role="alert" className="mt-3 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">Couldn't link: {link.error.message}</p>}
    </>
  )
}
