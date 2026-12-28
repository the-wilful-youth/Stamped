import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { matchPhoto, type MatchPlace } from '../../domain/photoMatch'
import { useDestinations } from '../constellation/queries'
import LinkControl from './LinkControl'
import { photoPath, useLinkPhoto, usePhotos, useSignedUrls, useUnlinkPhoto, useVisitDates, type Photo } from './queries'
import { findDuplicate, savePhoto, sha256Hex, type Saved } from './upload'
import { photoDate, primary, quiet, secondary } from './ui'

type Step = 'hashing' | 'duplicate' | 'reading' | 'converting' | 'saving' | 'uploading' | 'done' | 'error'

interface Item {
  key: string
  file: File
  batch: string // one drop or pick
  step: Step
  dupOf?: string // id of the earlier upload with the same bytes
  error?: string
  saved?: Saved
  matched?: string // destination id it was auto-linked to
}

// supabase-js can't report bytes sent, so progress is by step, and the label says which step.
const stepInfo: Record<Step, [number, string]> = {
  hashing: [1, 'Checking for duplicates'],
  duplicate: [1, 'Already uploaded'],
  reading: [2, 'Reading details and making previews'],
  converting: [2, 'Converting iPhone photo…'],
  saving: [3, 'Saving'],
  uploading: [4, 'Uploading'],
  done: [5, 'Uploaded'],
  error: [0, 'Failed'],
}

type Choice = 'skip' | 'upload'

const isImage = (f: File) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name)

/**
 * Drop zone + picker. With destinationId (place page) each photo is linked there; otherwise each is auto-linked to the visited
 * place it clearly matches by GPS + date (domain/photoMatch), and the rest wait in the Inbox. `incoming` = files shared in.
 */
export default function Uploader({ destinationId, incoming }: { destinationId?: string; incoming?: File[] }) {
  const input = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<Item[]>([])
  const [dragging, setDragging] = useState(false)
  const qc = useQueryClient()
  const link = useLinkPhoto()
  const photos = usePhotos().data
  const places = useDestinations().data
  const placeName = (id: string) => places?.find((d) => d.id === id)?.name
  const unlink = useUnlinkPhoto()
  const visits = useVisitDates().data
  const matchPlaces = useMemo<MatchPlace[]>(
    () => (places ?? []).map((d) => ({ ...d, visits: (visits ?? []).filter((v) => v.destinationId === d.id) })),
    [places, visits],
  )
  // "Apply to all duplicates in this batch": also covers duplicates in the batch not yet checked.
  const batchChoice = useRef(new Map<string, Choice>())

  const patch = (key: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)))

  const remove = (key: string) => setItems((xs) => xs.filter((x) => x.key !== key))

  const run = async ({ key, file, batch }: Item, keepDuplicate: boolean) => {
    try {
      patch(key, { step: 'hashing', error: undefined })
      const buf = await file.arrayBuffer()
      const sha = await sha256Hex(buf)
      const dupOf = keepDuplicate ? null : await findDuplicate(sha)
      if (dupOf) {
        const choice = batchChoice.current.get(batch)
        if (choice === 'skip') return remove(key)
        if (choice !== 'upload') return patch(key, { step: 'duplicate', dupOf })
      }
      const saved = await savePhoto(file, buf, sha, (step) => patch(key, { step }))
      let error: string | undefined
      let matched: string | undefined
      if (destinationId) {
        // Uploading from a place's page is the user's explicit choice of place: a confirmed manual link.
        await link.mutateAsync({ photoId: saved.id, destinationId, source: 'manual' }).catch((e: Error) => (error = `Uploaded, but couldn't link it here: ${e.message}`))
      } else {
        // Recorded as 'exif_confirmed' (no auto value in the enum): an EXIF match the user can undo right here.
        const id = matchPhoto({ lat: saved.lat, lon: saved.lon, takenAt: saved.takenAt }, matchPlaces)
        if (id) await link.mutateAsync({ photoId: saved.id, destinationId: id, source: 'exif_confirmed' }).then(() => (matched = id), () => undefined)
      }
      patch(key, { step: 'done', saved, error, matched })
      await qc.invalidateQueries({ queryKey: ['photos'] })
    } catch (e) {
      patch(key, { step: 'error', error: e instanceof Error ? e.message : String(e) })
    }
  }

  const add = async (files: FileList | File[] | null) => {
    if (!files?.length) return
    const batch = crypto.randomUUID()
    const added: Item[] = Array.from(files, (file) => ({ key: crypto.randomUUID(), file, batch, step: 'hashing' as Step }))
    const rejected = added.filter((x) => !isImage(x.file)).map((x) => ({ ...x, step: 'error' as Step, error: 'Not an image file.' }))
    setItems((xs) => [...xs, ...added.map((x) => rejected.find((r) => r.key === x.key) ?? x)])
    // One at a time: whole photos are held in memory while hashing and resizing.
    for (const it of added) if (isImage(it.file)) await run(it, false)
  }

  const drop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    void add(e.dataTransfer.files)
  }

  // Shared files arrive once per array; the ref stops a re-render (or StrictMode) from uploading them twice.
  const took = useRef<File[]>(undefined)
  useEffect(() => {
    if (!incoming?.length || took.current === incoming) return
    took.current = incoming
    void add(incoming)
  })

  const choose = async (it: Item, choice: Choice, all: boolean) => {
    if (all) batchChoice.current.set(it.batch, choice)
    const targets = all ? items.filter((x) => x.batch === it.batch && x.step === 'duplicate') : [it]
    if (choice === 'skip') return setItems((xs) => xs.filter((x) => !targets.some((t) => t.key === x.key)))
    for (const t of targets) await run(t, true)
  }
  const finished = items.filter((x) => x.step === 'done')

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-5 py-4 shadow-[inset_0_0_0_1px_var(--color-line)] motion-safe:transition-shadow ${dragging ? 'shadow-[inset_0_0_0_1.5px_var(--color-visited)]' : ''}`}
      >
        <p className="text-sm text-muted">{dragging ? 'Drop to upload' : 'Drag photos here, or'}</p>
        <button type="button" onClick={() => input.current?.click()} className={primary}>
          Add photos
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept="image/*,.heic,.heif"
          hidden
          onChange={(e) => {
            void add(e.target.files)
            e.target.value = '' // so picking the same file again still fires
          }}
        />
      </div>

      {items.length > 0 && (
        <div className="mt-3">
          <p className="sr-only" aria-live="polite">
            {finished.length} of {items.length} uploaded
          </p>
          <ul className="divide-y divide-line rounded-2xl bg-surface shadow-[inset_0_0_0_1px_var(--color-line)]">
            {items.map((it) => {
              const [n, label] = stepInfo[it.step]
              const busy = n > 0 && n < 5 && it.step !== 'duplicate'
              const photo = it.saved && photos?.find((p) => p.id === it.saved!.id)
              return (
                <li key={it.key} className="px-5 py-3.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate text-sm">{it.file.name}</span>
                    <span className="shrink-0 text-xs text-muted">{busy ? `Step ${n} of 4 · ${label}` : label}</span>
                  </div>
                  {busy && (
                    <div role="progressbar" aria-label={`Uploading ${it.file.name}`} aria-valuemin={0} aria-valuemax={4} aria-valuenow={n - 1} aria-valuetext={label} className="mt-2 h-1 overflow-hidden rounded-full bg-elevated">
                      <div className="h-full rounded-full bg-visited motion-safe:transition-[width] motion-safe:duration-300" style={{ width: `${((n - 0.5) / 4) * 100}%` }} />
                    </div>
                  )}

                  {it.step === 'duplicate' && (
                    <DuplicatePrompt
                      file={it.file}
                      existing={photos?.find((p) => p.id === it.dupOf)}
                      placeName={placeName}
                      inBatch={items.filter((x) => x.batch === it.batch).length > 1}
                      onChoose={(choice, all) => void choose(it, choice, all)}
                    />
                  )}

                  {it.error && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <p role="alert" className="mr-auto text-sm text-wishlist">{it.error}</p>
                      {it.step === 'error' && isImage(it.file) && (
                        <button type="button" onClick={() => run(it, false)} className={secondary}>Retry</button>
                      )}
                      <button type="button" onClick={() => remove(it.key)} className={quiet}>Dismiss</button>
                    </div>
                  )}

                  {it.step === 'done' && (
                    <div className="mt-2 space-y-2">
                      {it.saved?.conversionFailed ? (
                        <p className="text-sm text-muted">Couldn't convert this iPhone photo, so there's no preview. The original is saved.</p>
                      ) : (
                        !it.saved?.hasPreview && <p className="text-sm text-muted">Preview not available for this format. The original is saved.</p>
                      )}
                      {!destinationId && photo && (
                        photo.links.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm text-muted">
                              {it.matched ? 'Matched by location and date to' : 'Linked to'} {photo.links.map((l) => places?.find((d) => d.id === l.destinationId)?.name).filter(Boolean).join(', ')}.
                            </p>
                            {it.matched && (
                              <button
                                type="button"
                                disabled={unlink.isPending}
                                onClick={() => {
                                  const l = photo.links.find((x) => x.destinationId === it.matched)
                                  if (l) unlink.mutate(l.id, { onSuccess: () => patch(it.key, { matched: undefined }) })
                                }}
                                className={quiet}
                              >
                                Undo
                              </button>
                            )}
                          </div>
                        ) : (
                          <LinkControl photo={photo} />
                        )
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {finished.length > 0 && (
            <button type="button" onClick={() => setItems((xs) => xs.filter((x) => x.step !== 'done'))} className={`${quiet} mt-2 -ml-3.5`}>
              Clear finished
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const tile = 'flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-elevated p-2 text-center text-xs text-muted'

/** Side by side: the earlier upload (its 400px preview) and the new file (local, never uploaded unless chosen). */
function DuplicatePrompt({ file, existing, placeName, inBatch, onChoose }: {
  file: File
  existing?: Photo
  placeName: (id: string) => string | undefined
  inBatch: boolean
  onChoose: (choice: Choice, all: boolean) => void
}) {
  const [all, setAll] = useState(false)
  const img = useRef<HTMLImageElement>(null)
  const [localFailed, setLocalFailed] = useState(false)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    img.current!.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  const path = existing ? photoPath(existing, '400') : null
  const existingUrl = useSignedUrls(path ? [path] : []).data?.get(path ?? '')
  const place = existing?.links.map((l) => l.destinationId && placeName(l.destinationId)).find(Boolean)
  const details = existing ? [photoDate(existing), place].filter(Boolean).join(' · ') : ''

  return (
    <div role="group" aria-label={`${file.name} is already uploaded`} className="mt-2 space-y-3">
      <p className="text-sm text-muted">You've uploaded this exact photo before.</p>
      <div className="grid max-w-sm grid-cols-2 gap-3">
        <figure>
          {existingUrl ? (
            <img src={existingUrl} alt="Earlier upload" className={`${tile} object-cover p-0`} />
          ) : (
            <div className={tile}>{existingUrl === null ? 'No preview' : ''}</div>
          )}
          <figcaption className="mt-1 text-xs text-muted">
            Already uploaded{details && <span className="block text-text/70">{details}</span>}
          </figcaption>
        </figure>
        <figure>
          {/* HEIC shows only in Safari; elsewhere the img errors and the text tile takes over. */}
          <img ref={img} alt="New file" hidden={localFailed} onError={() => setLocalFailed(true)} className={`${tile} object-cover p-0`} />
          {localFailed && <div className={tile}>No preview in this browser</div>}
          <figcaption className="mt-1 text-xs text-muted">This file</figcaption>
        </figure>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onChoose('skip', all)} className={secondary}>Keep existing (skip)</button>
        <button type="button" onClick={() => onChoose('upload', all)} className={quiet}>Upload anyway</button>
        {inBatch && (
          <label className="ml-auto flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="accent-[var(--color-visited)] outline-none focus-visible:ring-2 focus-visible:ring-visited" />
            Apply to all duplicates in this batch
          </label>
        )}
      </div>
    </div>
  )
}
