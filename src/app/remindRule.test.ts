import { describe, expect, it } from 'vitest'
import { shouldRemind } from './remindRule'

const now = new Date('2026-12-28T00:00:00Z')
const base = { places: 10, photos: 0, lastExportAt: null, dismissedAt: null, now }

describe('shouldRemind', () => {
  it('needs something worth backing up', () => {
    expect(shouldRemind({ ...base, places: 9 })).toBe(false)
    expect(shouldRemind({ ...base, places: 0, photos: 1 })).toBe(true)
    expect(shouldRemind(base)).toBe(true)
  })

  it('waits 180 days after an export', () => {
    expect(shouldRemind({ ...base, lastExportAt: '2026-07-01T00:00:00Z' })).toBe(false)
    expect(shouldRemind({ ...base, lastExportAt: '2026-06-30T00:00:00Z' })).toBe(true)
  })

  it('stays hidden for 30 days after dismissal', () => {
    expect(shouldRemind({ ...base, dismissedAt: '2026-12-01T00:00:00Z' })).toBe(false)
    expect(shouldRemind({ ...base, dismissedAt: '2026-11-27T00:00:00Z' })).toBe(true)
  })
})
