type DatedPhoto = { id: string; takenAt: string | null }

/** YYYY-MM-DD of an instant in the device's time zone, the zone the user thinks of their trip in. */
export const localDate = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Photos taken on a trip's days (start and end inclusive) that aren't linked to it yet.
 * taken_at is an instant; it's read as a calendar date in the device's time zone. shortcut: a photo taken
 * abroad in a far-off time zone can land a day early or late at the edges; upgrade if photos ever store their zone.
 */
export function photosInTrip<P extends DatedPhoto>(photos: P[], start: string | null, end: string | null, linkedIds: ReadonlySet<string>): P[] {
  if (!start || !end) return []
  return photos.filter((p) => {
    if (!p.takenAt || linkedIds.has(p.id)) return false
    const day = localDate(p.takenAt)
    return day >= start && day <= end
  })
}
