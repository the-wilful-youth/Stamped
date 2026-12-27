import { useRef, useState, type DragEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useDestinations } from '../constellation/queries'
import LinkControl from './LinkControl'
import { useLinkPhoto, usePhotos } from './queries'
import { hasDuplicate, savePhoto, sha256Hex, type Saved } from './upload'
import { primary, quiet, secondary } from './ui'

type Step = 'hashing' | 'duplicate' | 'reading' | 'saving' | 'uploading' | 'done' | 'error'

interface Item {
  key: string
  file: File
  step: Step
  error?: string
  saved?: Saved
}

// supabase-js can't report bytes sent, so progress is by step, and the label says which step.
const stepInfo: Record<Step, [number, string]> = {
  hashing: [1, 'Checking for duplicates'],
  duplicate: [1, 'Already uploaded'],
  reading: [2, 'Reading details and making previews'],
  saving: [3, 'Saving'],
  uploading: [4, 'Uploading'],
  done: [5, 'Uploaded'],
  error: [0, 'Failed'],
}

const isImage = (f: File) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name)

/** Drop zone + picker. With destinationId (place page) each photo is linked there; otherwise the user is offered a link. */
export default function Uploader({ destinationId }: { destinationId?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<Item[]>([])
  const [dragging, setDragging] = useState(false)
  const qc = useQueryClient()
  const link = useLinkPhoto()
  const photos = usePhotos().data
  const places = useDestinations().data

  const patch = (key: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)))

  const run = async ({ key, file }: Item, keepDuplicate: boolean) => {
    try {
      patch(key, { step: 'hashing', error: undefined })
      const buf = await file.arrayBuffer()
      const sha = await sha256Hex(buf)
      if (!keepDuplicate && (await hasDuplicate(sha))) return patch(key, { step: 'duplicate' })
      const saved = await savePhoto(file, buf, sha, (step) => patch(key, { step }))
      let error: string | undefined
      if (destinationId) {
        // Uploading from a place's page is the user's explicit choice of place: a confirmed manual link.
        await link.mutateAsync({ photoId: saved.id, destinationId, source: 'manual' }).catch((e: Error) => (error = `Uploaded, but couldn't link it here: ${e.message}`))
      }
      patch(key, { step: 'done', saved, error })
      await qc.invalidateQueries({ queryKey: ['photos'] })
    } catch (e) {
      patch(key, { step: 'error', error: e instanceof Error ? e.message : String(e) })
    }
  }

  const add = async (files: FileList | null) => {
    if (!files?.length) return
    const added: Item[] = Array.from(files, (file) => ({ key: crypto.randomUUID(), file, step: 'hashing' as Step }))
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

  const remove = (key: string) => setItems((xs) => xs.filter((x) => x.key !== key))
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
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <p className="mr-auto text-sm text-muted">You've uploaded this exact photo before.</p>
                      <button type="button" onClick={() => remove(it.key)} className={secondary}>Skip</button>
                      <button type="button" onClick={() => run(it, true)} className={quiet}>Keep both</button>
                    </div>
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
                      {!it.saved?.hasPreview && <p className="text-sm text-muted">Preview not available for this format. The original is saved.</p>}
                      {!destinationId && photo && (
                        photo.links.length > 0 ? (
                          <p className="text-sm text-muted">
                            Linked to {photo.links.map((l) => places?.find((d) => d.id === l.destinationId)?.name).filter(Boolean).join(', ')}.
                          </p>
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
