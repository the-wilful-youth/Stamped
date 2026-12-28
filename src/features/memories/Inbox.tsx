import { useState } from 'react'
import LinkControl from './LinkControl'
import { photoPath, useSignedUrls, type Photo } from './queries'
import { photoDate, quiet } from './ui'

const KEY = 'stamped.inbox.dismissed'
const SHOW = 12

const readDismissed = () => {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return new Set<string>()
  }
}

/**
 * Photos not linked to any place, each with LinkControl's GPS suggestion (one tap to accept) or a place picker.
 * Dismiss only hides a photo here (it stays under Unassigned). shortcut: dismissals live in this browser's localStorage, not
 * synced across devices; move to a column if that matters. Renders nothing when the inbox is empty.
 */
export default function Inbox({ photos }: { photos: Photo[] }) {
  const [dismissed, setDismissed] = useState(readDismissed)
  const [all, setAll] = useState(false)
  const waiting = photos.filter((p) => p.links.length === 0 && !dismissed.has(p.id))
  const shown = all ? waiting : waiting.slice(0, SHOW)
  const urls = useSignedUrls(shown.map((p) => photoPath(p, '400')))
  if (waiting.length === 0) return null

  const dismiss = (id: string) => {
    const next = new Set(dismissed).add(id)
    // Only keep ids that are still unlinked, so the list can't grow forever.
    localStorage.setItem(KEY, JSON.stringify([...next].filter((x) => photos.some((p) => p.id === x && p.links.length === 0))))
    setDismissed(next)
  }

  return (
    <section id="inbox" aria-labelledby="inbox-title" className="mt-6 rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <h2 id="inbox-title" className="text-sm font-medium text-muted">
        Inbox <span className="tabular-nums">{waiting.length}</span>
      </h2>
      <p className="mt-1 text-xs text-muted">Photos that didn't clearly match a visit by location and date. Link each to a place, or dismiss it.</p>
      <ul className="mt-3 divide-y divide-line">
        {shown.map((p) => {
          const url = urls.data?.get(photoPath(p, '400'))
          return (
            <li key={p.id} className="flex gap-3 py-3">
              <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-elevated">
                {url && <img src={url} alt={p.caption ?? p.originalName ?? 'Photo'} loading="lazy" decoding="async" className="size-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="min-w-0 truncate text-xs text-muted">
                    {[photoDate(p), p.lat === null ? 'No location' : null].filter(Boolean).join(' · ') || 'No date or location'}
                  </p>
                  <button type="button" onClick={() => dismiss(p.id)} className={`${quiet} -my-2 shrink-0`}>
                    Dismiss
                  </button>
                </div>
                <LinkControl photo={p} />
              </div>
            </li>
          )
        })}
      </ul>
      {waiting.length > SHOW && (
        <button type="button" onClick={() => setAll(!all)} className={`${quiet} -ml-3.5 mt-1`}>
          {all ? 'Show fewer' : `Show all ${waiting.length}`}
        </button>
      )}
    </section>
  )
}
