import type { Stats } from './stats'

export type MilestoneInput = Stats & { photos: number; memories: number }

export interface Milestone {
  id: string
  title: string
  hint: string
  earned: boolean
}

/** Quiet, archival ink-stamp milestones computed purely from existing travel stats. */
export function computeMilestones(s: MilestoneInput): Milestone[] {
  const completedCircuit = s.lists.some((l) => l.total > 0 && l.visited >= l.total)
  return [
    { id: 'first-stamp', title: 'First stamp', hint: 'Record 1 visit', earned: s.totalVisits >= 1 },
    { id: 'ten-places', title: 'Ten places', hint: 'Visit 10 distinct places', earned: s.uniqueVisited >= 10 },
    { id: 'repeat-traveller', title: 'Repeat traveller', hint: 'Return to a place you loved', earned: s.totalVisits > s.uniqueVisited },
    { id: 'five-states', title: 'Five states', hint: 'Visit 5 Indian states or UTs', earned: s.indianStates >= 5 },
    { id: 'two-countries', title: 'Beyond borders', hint: 'Visit 2 or more countries', earned: s.countries >= 2 },
    { id: 'circuit-complete', title: 'Circuit complete', hint: 'Finish a followed Hot List', earned: completedCircuit },
    { id: 'storyteller', title: 'Memory keeper', hint: 'Save 5 memories', earned: s.memories >= 5 },
    { id: 'archivist', title: 'Photo archivist', hint: 'Upload 20 photos', earned: s.photos >= 20 },
  ]
}
