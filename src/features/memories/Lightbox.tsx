import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { useDestinations } from '../constellation/queries'
import { fetchDriveOriginalBlob, getDriveToken } from '../../lib/gdrive'
import LinkControl from './LinkControl'
import { bucket, photoPath, useDeletePhoto, usePhotos, useSignedUrls, useUnlinkPhoto, useUpdatePhoto, type Photo } from './queries'
import { altText, btn, danger, field, photoDate, primary, quiet, secondary, sectionTitle } from './ui'

const iconBtn = 'grid size-10 place-items-center rounded-full text-muted outline-none hover:bg-white/[0.06] hover:text-text focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-30 motion-safe:transition-colors'

/**
 * Full-screen viewer on a modal <dialog>: the browser traps focus and makes the page inert. Esc closes, arrows move,
 * focus returns to whatever opened it. `ids` is a snapshot so un-favouriting in the Favourites view doesn't jump.
 */
export default function Lightbox({ ids, startId, onClose }: { ids: string[]; startId: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [list, setList] = useState(ids)
  const [id, setId] = useState(startId)
  const photo = usePhotos().data?.find((p) => p.id === id)
  const index = list.indexOf(id)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    if (!ref.current?.open) ref.current?.showModal()
    return () => opener?.focus()
  }, [])

  const go = (step: number) => {
    const next = list[index + step]
    if (next) setId(next)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input, textarea, select')) return
    if (e.key === 'ArrowLeft') go(-1)
    if (e.key === 'ArrowRight') go(1)
  }

  const removed = () => {
    const next = list[index + 1] ?? list[index - 1]
    setList((l) => l.filter((x) => x !== id))
    if (next) setId(next)
    else onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-label="Photo viewer"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onKeyDown={onKeyDown}
      className="m-0 h-dvh max-h-none w-dvw max-w-none bg-bg p-0 text-text backdrop:bg-black/80"
    >
      <div className="flex h-full flex-col md:flex-row">
        <div className="relative flex min-h-[55vh] flex-1 items-center justify-center p-4 md:p-8">
          {photo && <Viewer key={photo.id} photo={photo} />}
          <button type="button" onClick={() => go(-1)} disabled={index <= 0} aria-label="Previous photo" className={`${iconBtn} absolute left-2 top-1/2 -translate-y-1/2 bg-bg/60`}>
            <svg viewBox="0 0 16 16" aria-hidden className="size-4 fill-none stroke-current stroke-[1.5]"><path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <button type="button" onClick={() => go(1)} disabled={index >= list.length - 1} aria-label="Next photo" className={`${iconBtn} absolute right-2 top-1/2 -translate-y-1/2 bg-bg/60`}>
            <svg viewBox="0 0 16 16" aria-hidden className="size-4 fill-none stroke-current stroke-[1.5]"><path d="m6 3 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>

        <aside className="w-full shrink-0 overflow-auto bg-surface p-6 shadow-[inset_1px_0_0_var(--color-line)] md:w-[22rem]">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted tabular-nums" aria-live="polite">
              {index + 1} of {list.length}
            </p>
            <button type="button" autoFocus onClick={onClose} aria-label="Close viewer" className="-m-1.5 grid size-8 place-items-center rounded-full text-muted outline-none hover:bg-white/[0.06] hover:text-text focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors">
              ✕
            </button>
          </div>
          {photo ? <Details key={photo.id} photo={photo} onDeleted={removed} /> : <p className="mt-4 text-sm text-muted">This photo is no longer available.</p>}
        </aside>
      </div>
    </dialog>
  )
}

function Viewer({ photo }: { photo: Photo }) {
  const urls = useSignedUrls([photoPath(photo, '1600')])
  const places = useDestinations().data
  const url = urls.data?.get(photoPath(photo, '1600'))
  if (url) return <img src={url} alt={altText(photo, (id) => places?.find((d) => d.id === id)?.name)} className="max-h-full max-w-full rounded-lg object-contain" />
  if (url === null) return <p className="text-sm text-muted">Preview not available for this format. Use Open original to download it.</p>
  if (urls.isError) return <p role="alert" className="text-sm text-wishlist">Couldn't load this photo.</p>
  return <p className="text-sm text-muted">Loading…</p>
}

function Details({ photo, onDeleted }: { photo: Photo; onDeleted: () => void }) {
  const places = useDestinations().data ?? []
  const update = useUpdatePhoto()
  const unlink = useUnlinkPhoto()
  const del = useDeletePhoto()
  const [caption, setCaption] = useState(photo.caption ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [openError, setOpenError] = useState('')
  const failed = [update, unlink, del].find((m) => m.isError)?.error

  const openOriginal = async () => {
    setOpenError('')
    const tab = window.open('', '_blank') // open now, inside the click, so popup blockers allow it
    if (photo.storageProvider === 'gdrive' && photo.driveFileId) {
      const token = getDriveToken()
      if (!token || !tab) {
        tab?.close()
        return setOpenError(token ? 'Allow pop-ups to open the original.' : 'Reconnect Google Drive in Settings to open this original.')
      }
      try {
        const blob = await fetchDriveOriginalBlob(token, photo.driveFileId)
        const objUrl = URL.createObjectURL(blob)
        tab.opener = null
        tab.location.href = objUrl
        setTimeout(() => URL.revokeObjectURL(objUrl), 60_000)
      } catch (e) {
        tab.close()
        setOpenError(e instanceof Error ? e.message : "Couldn't open the original from Google Drive.")
      }
      return
    }
    const { data, error } = await bucket().createSignedUrl(photoPath(photo, 'original'), 3600)
    if (error || !tab) {
      tab?.close()
      return setOpenError(error ? "Couldn't open the original." : 'Allow pop-ups to open the original.')
    }
    tab.opener = null
    tab.location.href = data.signedUrl
  }

  const dirty = caption.trim() !== (photo.caption ?? '')

  return (
    <div className="mt-4 space-y-6">
      <div>
        <p className="font-display text-2xl leading-tight">{photoDate(photo) ?? 'Date not recorded'}</p>
        {photo.originalName && <p className="mt-1 truncate text-sm text-muted">{photo.originalName}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={photo.favourite} disabled={update.isPending} onClick={() => update.mutate({ id: photo.id, favourite: !photo.favourite })} className={photo.favourite ? `${btn} bg-sacred/10 text-sacred shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-sacred)_30%,transparent)]` : secondary}>
            {photo.favourite ? 'Favourite' : 'Add to favourites'}
          </button>
          <button type="button" onClick={openOriginal} className={secondary}>
            Open original
          </button>
        </div>
        {openError && <p role="alert" className="mt-2 text-sm text-wishlist">{openError}</p>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          update.mutate({ id: photo.id, caption: caption.trim() || null })
        }}
      >
        <label htmlFor="caption" className={sectionTitle}>Caption</label>
        <textarea id="caption" rows={3} maxLength={2000} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="What was happening here?" className={`${field} mt-2 w-full resize-y placeholder:text-muted`} />
        {dirty && (
          <button type="submit" disabled={update.isPending} className={`${primary} mt-2`}>
            Save caption
          </button>
        )}
      </form>

      <section aria-labelledby="photo-places">
        <h3 id="photo-places" className={sectionTitle}>Places</h3>
        {photo.links.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {photo.links.map((l) => {
              const d = places.find((x) => x.id === l.destinationId)
              if (!d) return null
              return (
                <li key={l.id} className="flex items-center justify-between gap-2 rounded-lg bg-elevated px-3 py-2 text-sm shadow-[inset_0_0_0_1px_var(--color-line)]">
                  <Link to={`/places/${d.id}`} className="min-w-0 truncate rounded outline-none hover:underline focus-visible:ring-2 focus-visible:ring-visited">{d.name}</Link>
                  <button type="button" disabled={unlink.isPending} onClick={() => unlink.mutate(l.id)} className="rounded text-xs text-muted underline underline-offset-2 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
                    Unlink
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="mt-3">
          <LinkControl photo={photo} />
        </div>
      </section>

      <div className="border-t border-line pt-4">
        {confirmDelete ? (
          <div role="group" aria-label="Confirm delete" className="rounded-xl bg-elevated p-3.5 shadow-[inset_0_0_0_1px_var(--color-line)]">
            <p className="text-sm leading-snug">Delete this photo and its files? This can't be undone.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" autoFocus disabled={del.isPending} onClick={() => del.mutate(photo, { onSuccess: onDeleted })} className={danger}>
                Delete
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className={secondary}>Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className={`${quiet} -ml-3.5`}>
            Delete photo
          </button>
        )}
      </div>

      {failed && (
        <p role="alert" className="rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">
          Couldn't save: {failed.message}
        </p>
      )}
    </div>
  )
}
