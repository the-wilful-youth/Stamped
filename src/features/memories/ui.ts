import { formatVisitDate } from '../../domain/dates'
import type { Photo } from './queries'

// Same recipes as the constellation panels.
export const btn = 'rounded-lg px-3.5 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60 motion-safe:transition-colors'
export const primary = `${btn} bg-visited font-medium text-bg hover:opacity-90`
export const danger = `${btn} bg-wishlist font-medium text-bg hover:opacity-90`
export const secondary = `${btn} bg-elevated text-text shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-white/[0.08]`
export const quiet = `${btn} text-muted hover:bg-white/[0.04] hover:text-text`
export const field = 'rounded-lg bg-elevated px-3 py-2 text-sm text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-visited'
export const sectionTitle = 'text-xs font-medium uppercase tracking-wider text-muted'

export const photoDate = (p: Pick<Photo, 'takenAt'>) => (p.takenAt ? formatVisitDate(p.takenAt.slice(0, 10), 'day') : null)

/** Caption, else "Photo at <place>, <date>". */
export function altText(p: Photo, placeName: (id: string) => string | undefined) {
  if (p.caption?.trim()) return p.caption.trim()
  const place = p.links.map((l) => l.destinationId && placeName(l.destinationId)).find(Boolean)
  const date = photoDate(p)
  return [place ? `Photo at ${place}` : 'Photo', date].filter(Boolean).join(', ')
}
