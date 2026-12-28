import { useEffect, useState } from 'react'
import { segmentClass } from '../constellation/labels'
import Inbox from './Inbox'
import Lightbox from './Lightbox'
import MemoryList from './MemoryList'
import OnThisDay from './OnThisDay'
import PhotoGrid from './PhotoGrid'
import Uploader from './Uploader'
import { usePhotos, type Photo } from './queries'
import { takeSharedFiles } from './shared'

type Filter = 'all' | 'favourites' | 'unassigned'
const filters: { value: Filter; label: string; test: (p: Photo) => boolean; empty: string }[] = [
  { value: 'all', label: 'All', test: () => true, empty: 'No photos yet. Add some above.' },
  { value: 'favourites', label: 'Favourites', test: (p) => p.favourite, empty: 'No favourites yet. Open a photo to mark it.' },
  { value: 'unassigned', label: 'Unassigned', test: (p) => p.links.length === 0, empty: 'Every photo is linked to a place.' },
]

export default function MemoriesPage() {
  const photos = usePhotos()
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<{ ids: string[]; id: string } | null>(null)
  const f = filters.find((x) => x.value === filter)!
  const shown = (photos.data ?? []).filter(f.test)
  // Photos shared from the phone's share sheet (PWA share target) wait in the Cache API until this page picks them up.
  const [shared, setShared] = useState<File[]>()
  useEffect(() => {
    takeSharedFiles().then((files) => files.length && setShared(files), () => undefined)
  }, [])

  return (
    <div className="mx-auto max-w-6xl p-6 md:p-10">
      <h1 className="font-display text-4xl">Memories</h1>
      <p className="mt-2 text-sm text-muted">Your photos and the notes that go with them.</p>
      <OnThisDay />
      {photos.data && <Inbox photos={photos.data} />}

      <section aria-labelledby="photos-title" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
          <h2 id="photos-title" className="font-display text-2xl">
            Photos {photos.data && photos.data.length > 0 && <span className="font-sans text-sm text-muted tabular-nums">{photos.data.length}</span>}
          </h2>
          <div role="group" aria-label="Show photos" className="flex gap-0.5 rounded-lg bg-surface p-1 shadow-[inset_0_0_0_1px_var(--color-line)]">
            {filters.map((x) => (
              <button key={x.value} type="button" aria-pressed={filter === x.value} onClick={() => setFilter(x.value)} className={segmentClass(filter === x.value)}>
                {x.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <Uploader incoming={shared} />
        </div>

        <div className="mt-6">
          {photos.isPending ? (
            <p className="text-sm text-muted">Loading…</p>
          ) : photos.isError ? (
            <p role="alert" className="text-sm text-wishlist">Couldn't load photos.</p>
          ) : shown.length === 0 ? (
            <p className="text-sm text-muted">{f.empty}</p>
          ) : (
            <PhotoGrid photos={shown} onOpen={(id) => setOpen({ ids: shown.map((p) => p.id), id })} />
          )}
        </div>
      </section>

      <MemoryList />

      {open && <Lightbox ids={open.ids} startId={open.id} onClose={() => setOpen(null)} />}
    </div>
  )
}
