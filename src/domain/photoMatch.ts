import type { DatePrecision } from './dates'
import { distanceKm, type LatLon } from './nearest'
import { localDate } from './tripPhotos'

export interface MatchVisit {
  startDate: string | null // YYYY-MM-DD
  endDate: string | null
  precision: DatePrecision
}
export interface MatchPlace extends LatLon {
  id: string
  visits: MatchVisit[]
}
export interface MatchPhoto {
  lat: number | null
  lon: number | null
  takenAt: string | null // ISO instant
}

// 2 km = the same "taken near" radius LinkControl suggests; ±1 day on day-precision visits absorbs time zones and overnight stays.
export const MATCH_KM = 2
const SLACK_DAYS = 1

const shift = (day: string, days: number) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** Whether a photo taken on `day` (local YYYY-MM-DD) falls in the visit, read only as precisely as the visit was recorded. */
export function dateFits(v: MatchVisit, day: string): boolean {
  if (!v.startDate || v.precision === 'unknown') return false
  const end = v.endDate ?? v.startDate
  if (v.precision === 'day') return day >= shift(v.startDate, -SLACK_DAYS) && day <= shift(end, SLACK_DAYS)
  const len = v.precision === 'month' ? 7 : 4 // compare YYYY-MM or YYYY
  return day.slice(0, len) >= v.startDate.slice(0, len) && day.slice(0, len) <= end.slice(0, len)
}

/**
 * The one visited place a photo clearly belongs to, or null (it goes to the Inbox) when it has no GPS, no visited place is
 * within MATCH_KM, its date contradicts every dated visit, or more than one place is equally plausible.
 * Places without visits (wishlist/planned) are never auto-matched.
 */
export function matchPhoto(photo: MatchPhoto, places: readonly MatchPlace[]): string | null {
  if (photo.lat === null || photo.lon === null) return null
  const p = { lat: photo.lat, lon: photo.lon }
  const near = places.filter((d) => d.visits.length > 0 && distanceKm(p, d) <= MATCH_KM)
  if (near.length === 0) return null
  const day = photo.takenAt ? localDate(photo.takenAt) : null
  const fits = day ? near.filter((d) => d.visits.some((v) => dateFits(v, day))) : []
  if (fits.length) return fits.length === 1 ? fits[0].id : null
  // No visit's date confirms it: accept on GPS alone only if it's the only place nearby and no dated visit contradicts the photo.
  const [only] = near
  const contradicted = day !== null && only.visits.some((v) => v.startDate && v.precision !== 'unknown')
  return near.length === 1 && !contradicted ? only.id : null
}
