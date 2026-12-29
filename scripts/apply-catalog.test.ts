import { describe, expect, it } from 'vitest'
import { describeDiff, diffSnapshots } from './apply-catalog.mjs'

const snap = (places: [string, string][], lists: [string, string][] = [], memberships: [string, string][] = []) => ({
  places: places.map(([key, val]) => ({ key, val })),
  lists: lists.map(([key, val]) => ({ key, val })),
  memberships: memberships.map(([key, val]) => ({ key, val })),
})

describe('catalog apply report', () => {
  it('reports added, changed and removed entries per kind', () => {
    const before = snap([['kedarnath', '(a)'], ['tungnath', '(b)']], [['panch-kedar', '(x)']], [['panch-kedar/kedarnath', '1'], ['panch-kedar/tungnath', '2']])
    const after = snap([['kedarnath', '(a2)'], ['tungnath', '(b)'], ['rudranath', '(c)']], [['panch-kedar', '(x)']], [['panch-kedar/kedarnath', '1'], ['panch-kedar/rudranath', '2']])
    const d = diffSnapshots(before, after)
    expect(d.places).toEqual({ added: ['rudranath'], changed: ['kedarnath'], removed: [] })
    expect(d.lists).toEqual({ added: [], changed: [], removed: [] })
    expect(d.memberships).toEqual({ added: ['panch-kedar/rudranath'], changed: [], removed: ['panch-kedar/tungnath'] })
    expect(describeDiff(d)).toBe(
      'places: 1 added (rudranath); 1 changed (kedarnath)\nlists: no change\nmemberships: 1 added (panch-kedar/rudranath); 1 removed (panch-kedar/tungnath)',
    )
  })

  it('shortens long lists', () => {
    const after = snap(Array.from({ length: 10 }, (_, i) => [`p${i}`, 'v'] as [string, string]))
    expect(describeDiff(diffSnapshots(snap([]), after)).split('\n')[0]).toBe('places: 10 added (p0, p1, p2, p3, p4, p5, p6, p7, … 2 more)')
  })
})
