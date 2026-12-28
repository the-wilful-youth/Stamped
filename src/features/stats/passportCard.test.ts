import { describe, expect, it } from 'vitest'
import type { Stats } from '../../domain/stats'
import { cardContent } from './passportCard'

const base: Stats = { uniqueVisited: 1, totalVisits: 1240, indianStates: 7, countries: 1, wishlist: 0, planned: 0, byYear: [], byMonth: {}, undated: 0, lists: [] }

describe('cardContent', () => {
  it('singular/plural labels and Indian digit grouping', () => {
    expect(cardContent(base).figures).toEqual([
      { value: '1', label: 'place visited' },
      { value: '1,240', label: 'visits' },
      { value: '7', label: 'Indian states' },
      { value: '1', label: 'country' },
    ])
  })

  it('shows the 3 lists furthest along by share, skipping empty ones', () => {
    const lists = [
      { id: 'a', name: '12 Jyotirlingas', visited: 3, total: 12 },
      { id: 'b', name: 'Char Dham', visited: 2, total: 4 },
      { id: 'c', name: 'Panch Kedar', visited: 1, total: 5 },
      { id: 'd', name: 'Sapta Puri', visited: 0, total: 7 },
      { id: 'e', name: 'Empty', visited: 0, total: 0 },
    ]
    expect(cardContent({ ...base, lists }).lists.map((l) => l.name)).toEqual(['Char Dham', '12 Jyotirlingas', 'Panch Kedar'])
  })

  it('names the highest place visited, when known', () => {
    expect(cardContent(base).highest).toBeNull()
    expect(cardContent({ ...base, highest: { name: 'Tungnath Temple', elevationM: 3680 } }).highest).toBe('Highest: Tungnath Temple · 3,680 m')
  })
})
