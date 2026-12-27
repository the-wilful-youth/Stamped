import type { DestinationStatus } from '../../domain/types'

export const statusLabel: Record<DestinationStatus, string> = { visited: 'Visited', planned: 'Planned', wishlist: 'Wishlist' }

export const segmentClass = (on: boolean) =>
  [
    'rounded px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors',
    on ? 'bg-elevated font-semibold text-text' : 'text-muted hover:text-text',
  ].join(' ')
