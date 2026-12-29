import { describe, expect, it, vi } from 'vitest'
import { formatVisitDate } from '../../domain/dates'
import type { LinkedDestination } from '../../domain/progress'

vi.mock('../../lib/supabase', () => ({ supabase: {} })) // needs env vars CI doesn't have; unused here
const { buildSealSections, firstVisitDates } = await import('./queries')

const site = (id: string, name: string) => ({ id, slug: id, name, alternateNames: [], city: null, region: null, countryCode: 'IN', lat: 0, lon: 0, verification: 'verified' as const, source: 's', notes: null })

describe('firstVisitDates', () => {
  it('keeps the earliest dated visit per place and ignores undated ones', () => {
    const first = firstVisitDates([
      { destination_id: 'd1', start_date: '2025-06-01', date_precision: 'day' },
      { destination_id: 'd1', start_date: '2024-03-01', date_precision: 'month' },
      { destination_id: 'd1', start_date: null, date_precision: 'unknown' },
      { destination_id: 'd2', start_date: '2023-01-01', date_precision: 'unknown' },
    ])
    expect(first.get('d1')).toEqual({ date: '2024-03-01', precision: 'month' })
    expect(first.has('d2')).toBe(false)
  })
})

describe('buildSealSections', () => {
  const lists = [
    { id: 'jyoti', slug: '12-jyotirlingas', name: '12 Jyotirlingas', kind: 'sacred' as const, places: [site('kedarnath', 'Kedarnath'), site('vaidyanath', 'Baidyanath, Deoghar')] },
    { id: 'unesco', slug: 'unesco-india', name: 'UNESCO India', kind: 'other' as const, places: [site('hampi', 'Hampi')] },
  ]
  const alternatives = [{ ...site('parli', 'Vaijnath, Parli'), alternativeOf: 'vaidyanath' }]
  const mine: LinkedDestination[] = [
    { id: 'dk', name: 'Kedarnath', lat: 0, lon: 0, placeId: 'kedarnath', status: 'visited' },
    { id: 'dp', name: 'Parli', lat: 0, lon: 0, placeId: 'parli', status: 'visited' },
    { id: 'dh', name: 'Hampi', lat: 0, lon: 0, placeId: 'hampi', status: 'wishlist' },
  ]

  it('shows only followed lists, counts the chosen site for contested slots, and dates the first visit', () => {
    const sections = buildSealSections(lists, new Set(['jyoti']), mine, alternatives, new Map([['vaidyanath', 'parli']]), new Map([['dk', { date: '2024-05-10', precision: 'day' as const }]]))
    expect(sections.map((s) => s.slug)).toEqual(['12-jyotirlingas'])
    const [kedarnath, slot] = sections[0].entries
    expect(kedarnath).toMatchObject({ key: 'jyoti:kedarnath', visited: true, sacred: true, date: formatVisitDate('2024-05-10', 'day') })
    expect(slot).toMatchObject({ key: 'jyoti:vaidyanath', place: { id: 'parli', name: 'Vaijnath, Parli' }, visited: true, date: null }) // visited, no dated visit
  })

  it('leaves a slot empty without the choice, and a wishlisted site is not a seal', () => {
    const sections = buildSealSections(lists, new Set(['jyoti', 'unesco']), mine, alternatives, new Map(), new Map())
    expect(sections[0].entries[1]).toMatchObject({ place: { id: 'vaidyanath' }, visited: false }) // Parli visited, but not chosen for this slot
    expect(sections[1].entries[0]).toMatchObject({ place: { id: 'hampi' }, visited: false, sacred: false })
  })
})
