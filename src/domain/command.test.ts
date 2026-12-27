import { describe, expect, it } from 'vitest'
import { filterCommands, type CommandItem } from './command'

const items: CommandItem[] = [
  { id: 'p1', group: 'Pages', label: 'My Constellation', to: '/', keywords: 'map home' },
  { id: 'p2', group: 'Pages', label: 'Hot Lists', to: '/hot-lists', keywords: 'sacred pilgrimage' },
  { id: 'd1', group: 'Places', label: 'Kedarnath', subtitle: 'Uttarakhand, IN', to: '/places/1' },
  { id: 'd2', group: 'Places', label: 'Varanasi', subtitle: 'Uttar Pradesh, IN', to: '/places/2' },
  { id: 'j1', group: 'Journeys', label: 'Garhwal Yatra', subtitle: 'Completed', to: '/journeys/1' },
  ...Array.from({ length: 8 }, (_, i) => ({
    id: `hl-${i}`,
    group: 'Hot Lists' as const,
    label: `Circuit ${i + 1}`,
    to: `/hot-lists/c-${i + 1}`,
  })),
]

describe('filterCommands', () => {
  it('caps each group when query is empty', () => {
    const out = filterCommands(items, '')
    expect(out.filter((x) => x.group === 'Hot Lists')).toHaveLength(6)
    expect(out.filter((x) => x.group === 'Places')).toHaveLength(2)
  })

  it('matches label, subtitle, and keywords case-insensitively', () => {
    expect(filterCommands(items, 'uttarakhand').map((x) => x.id)).toEqual(['d1'])
    expect(filterCommands(items, 'SACRED').map((x) => x.id)).toEqual(['p2'])
    expect(filterCommands(items, 'garhwal').map((x) => x.id)).toEqual(['j1'])
  })

  it('returns empty array when nothing matches', () => {
    expect(filterCommands(items, 'atlantis')).toEqual([])
  })
})
