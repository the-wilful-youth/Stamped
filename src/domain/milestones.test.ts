import { describe, expect, it } from 'vitest'
import { computeMilestones, type MilestoneInput } from './milestones'

const base: MilestoneInput = {
  uniqueVisited: 0,
  totalVisits: 0,
  indianStates: 0,
  countries: 0,
  planned: 0,
  wishlist: 0,
  photos: 0,
  memories: 0,
  byYear: [],
  byMonth: {},
  undated: 0,
  lists: [],
}

describe('computeMilestones', () => {
  it('marks none earned for an empty atlas', () => {
    expect(computeMilestones(base).every((m) => !m.earned)).toBe(true)
  })

  it('earns milestones as stats cross each threshold', () => {
    const earned = computeMilestones({
      ...base,
      uniqueVisited: 10,
      totalVisits: 12,
      indianStates: 5,
      countries: 2,
      photos: 25,
      memories: 5,
      lists: [{ id: 'c1', name: 'Char Dham', visited: 4, total: 4 }],
    })
      .filter((m) => m.earned)
      .map((m) => m.id)

    expect(earned).toEqual([
      'first-stamp',
      'ten-places',
      'repeat-traveller',
      'five-states',
      'two-countries',
      'circuit-complete',
      'storyteller',
      'archivist',
    ])
  })
})
