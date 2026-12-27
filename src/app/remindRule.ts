const DAY = 86_400_000
export const REMIND_AFTER_DAYS = 180
export const SNOOZE_DAYS = 30

/** Remind once there's something worth keeping, the last export is old or missing, and the user hasn't just dismissed it. */
export function shouldRemind(o: { places: number; photos: number; lastExportAt: string | null; dismissedAt: string | null; now: Date }) {
  const ago = (iso: string | null) => (iso ? (o.now.getTime() - Date.parse(iso)) / DAY : Infinity)
  return (o.places >= 10 || o.photos >= 1) && ago(o.lastExportAt) > REMIND_AFTER_DAYS && ago(o.dismissedAt) > SNOOZE_DAYS
}
