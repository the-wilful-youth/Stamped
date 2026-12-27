import { useDestinations } from '../constellation/queries'
import { photoPath, useSignedUrls, type Photo } from './queries'
import { altText } from './ui'

interface Props {
  photos: Photo[]
  onOpen: (id: string) => void
  /** Turns tiles into toggles (picking photos for a memory). */
  selected?: ReadonlySet<string>
  size?: 'large' | 'small'
}

const cols = {
  large: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  small: 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6',
}

/** Square 400px thumbnails, loaded lazily. A photo with no preview (HEIC outside Safari) gets a text tile. */
export default function PhotoGrid({ photos, onOpen, selected, size = 'large' }: Props) {
  const urls = useSignedUrls(photos.map((p) => photoPath(p, '400')))
  const places = useDestinations().data
  const placeName = (id: string) => places?.find((d) => d.id === id)?.name

  return (
    <ul className={`grid gap-1.5 ${cols[size]}`}>
      {photos.map((p) => {
        const url = urls.data?.get(photoPath(p, '400'))
        const alt = altText(p, placeName)
        const on = selected?.has(p.id)
        return (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onOpen(p.id)}
              aria-pressed={selected ? on : undefined}
              aria-label={url ? undefined : alt}
              className={`group relative block aspect-square w-full overflow-hidden rounded-lg bg-elevated outline-none focus-visible:ring-2 focus-visible:ring-visited ${on ? 'ring-2 ring-visited' : ''}`}
            >
              {url ? (
                <img src={url} alt={alt} loading="lazy" decoding="async" className={`size-full object-cover motion-safe:transition-opacity group-hover:opacity-85 ${selected && !on ? 'opacity-60' : ''}`} />
              ) : url === null ? (
                <span className="flex size-full flex-col items-center justify-center gap-1 p-3 text-center text-xs leading-snug text-muted">
                  Preview not available for this format
                  <span className="max-w-full truncate text-text/70">{p.originalName}</span>
                </span>
              ) : null}
              {p.favourite && !selected && (
                <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-bg/70">
                  <svg viewBox="0 0 16 16" className="size-3 fill-sacred" aria-hidden>
                    <path d="M8 1.5l1.9 4 4.4.5-3.3 3 .9 4.4L8 11.2l-3.9 2.2.9-4.4-3.3-3 4.4-.5z" />
                  </svg>
                  <span className="sr-only">Favourite</span>
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
