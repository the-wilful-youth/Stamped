import { useState } from 'react'
import { nearest } from '../../domain/nearest'
import { useDestinations } from '../constellation/queries'
import { useLinkPhoto, type Photo } from './queries'
import { field, primary, quiet, secondary } from './ui'

/**
 * Link a photo to a place. If it has GPS within 2 km of one of your places, that's offered first.
 * Nothing is linked until the user clicks: accepting the suggestion records 'exif_confirmed', anything else 'manual'.
 */
export default function LinkControl({ photo }: { photo: Photo }) {
  const places = useDestinations().data ?? []
  const link = useLinkPhoto()
  const [dismissed, setDismissed] = useState(false)
  const [choice, setChoice] = useState('')

  const linked = new Set(photo.links.map((l) => l.destinationId))
  const options = places.filter((d) => !linked.has(d.id)).sort((a, b) => a.name.localeCompare(b.name))
  const suggestion = !dismissed && photo.lat !== null && photo.lon !== null ? nearest({ lat: photo.lat, lon: photo.lon }, options) : null

  const error = link.error && (
    <p role="alert" className="mt-2 text-sm text-wishlist">
      Couldn't link: {link.error.message}
    </p>
  )

  if (suggestion)
    return (
      <div>
        <p className="text-sm">
          Taken near <span className="font-medium">{suggestion.name}</span>. Link it there?
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" disabled={link.isPending} onClick={() => link.mutate({ photoId: photo.id, destinationId: suggestion.id, source: 'exif_confirmed' })} className={primary}>
            Link to {suggestion.name}
          </button>
          <button type="button" onClick={() => setDismissed(true)} className={quiet}>
            Choose another place
          </button>
        </div>
        {error}
      </div>
    )

  if (options.length === 0) return <p className="text-sm text-muted">{places.length ? 'Linked to all your places.' : 'Add places on My Constellation to link photos to them.'}</p>

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (choice) link.mutate({ photoId: photo.id, destinationId: choice, source: 'manual' }, { onSuccess: () => setChoice('') })
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`link-${photo.id}`}>Place</label>
        {/* Native select: type-ahead finds a place by name. */}
        <select id={`link-${photo.id}`} value={choice} onChange={(e) => setChoice(e.target.value)} className={`${field} min-w-0 flex-1`}>
          <option value="">Pick a place…</option>
          {options.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
              {d.region ? `, ${d.region}` : ''}
            </option>
          ))}
        </select>
        <button type="submit" disabled={!choice || link.isPending} className={secondary}>
          Link
        </button>
      </div>
      {error}
    </form>
  )
}
