import type { DestinationStatus } from '../../domain/types'

export const statusLabel: Record<DestinationStatus, string> = { visited: 'Visited', planned: 'Planned', wishlist: 'Wishlist' }

/** Same token as the map marker, so the dot doubles as a legend. */
export const statusDot: Record<DestinationStatus, string> = { visited: 'bg-visited', planned: 'bg-planned', wishlist: 'bg-wishlist' }

export const segmentClass = (on: boolean) =>
  [
    'rounded-md px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors',
    on ? 'bg-elevated font-medium text-text shadow-[inset_0_0_0_1px_var(--color-line)]' : 'text-muted hover:text-text',
  ].join(' ')
