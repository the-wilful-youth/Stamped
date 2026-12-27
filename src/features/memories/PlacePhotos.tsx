import { useState } from 'react'
import Lightbox from './Lightbox'
import PhotoGrid from './PhotoGrid'
import Uploader from './Uploader'
import { usePhotos } from './queries'

// Contract: the place page renders this in its Photos section. Keep the props stable.
export default function PlacePhotos({ destinationId }: { destinationId: string }) {
  const photos = usePhotos()
  const [open, setOpen] = useState<{ ids: string[]; id: string } | null>(null)
  const linked = (photos.data ?? []).filter((p) => p.links.some((l) => l.destinationId === destinationId))

  return (
    <div className="space-y-4">
      {photos.isPending ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : photos.isError ? (
        <p role="alert" className="text-sm text-wishlist">Couldn't load photos.</p>
      ) : linked.length === 0 ? (
        <p className="text-sm text-muted">No photos linked to this place yet.</p>
      ) : (
        <PhotoGrid photos={linked} size="small" onOpen={(id) => setOpen({ ids: linked.map((p) => p.id), id })} />
      )}
      <Uploader destinationId={destinationId} />
      {open && <Lightbox ids={open.ids} startId={open.id} onClose={() => setOpen(null)} />}
    </div>
  )
}
