import { sortKey, type Dated } from './timeline'
import { localDate } from './tripPhotos'

type TripRange = { id: string; startDate: string | null; endDate: string | null }
type Visit = Dated & { tripId: string | null; place: { id: string } }
type Photo = { takenAt: string | null; favourite: boolean; links: { destinationId: string | null }[] }

const inRange = (day: string | null | undefined, t: TripRange) => !!day && !!t.startDate && !!t.endDate && day >= t.startDate && day <= t.endDate

/** The visit a replay stop shows: one linked to this trip, else one dated within the trip's days. Never an unrelated visit. */
export function stopVisit<V extends Visit>(placeId: string, trip: TripRange, visits: V[]): V | undefined {
  const mine = visits.filter((v) => v.place.id === placeId)
  return mine.find((v) => v.tripId === trip.id) ?? mine.find((v) => inRange(sortKey(v), trip))
}

/** A stop's lead photo among those linked to the place: taken on the trip's days first, then favourites, then list order. */
export function leadPhoto<P extends Photo>(placeId: string, trip: TripRange, photos: P[]): P | undefined {
  let best: P | undefined
  let bestScore = -1
  for (const p of photos) {
    if (!p.links.some((l) => l.destinationId === placeId)) continue
    const score = (inRange(p.takenAt && localDate(p.takenAt), trip) ? 2 : 0) + (p.favourite ? 1 : 0)
    if (score > bestScore) [best, bestScore] = [p, score]
  }
  return best
}

/** True when the `next` route is `prev` plus one more [lon, lat] point at the end: the replay reached a new stop. */
export const extendsByOne = (prev: [number, number][], next: [number, number][]) =>
  prev.length > 0 && next.length === prev.length + 1 && prev.every((p, k) => p[0] === next[k][0] && p[1] === next[k][1])
