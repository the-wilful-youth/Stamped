export type MapStyle = 'dark' | 'satellite' | 'light'

export const MAP_STYLES: { value: MapStyle; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'satellite', label: 'Satellite' },
  { value: 'light', label: 'Light' },
]

const KEY = 'stamped.mapStyle'

/** Anything unknown (or unreadable storage) falls back to the Dark Atlas. */
export const parseMapStyle = (raw: string | null): MapStyle => MAP_STYLES.find((s) => s.value === raw)?.value ?? 'dark'

export function loadMapStyle(): MapStyle {
  try {
    return parseMapStyle(localStorage.getItem(KEY))
  } catch {
    return 'dark'
  }
}

export function saveMapStyle(s: MapStyle) {
  try {
    localStorage.setItem(KEY, s)
  } catch {
    // private mode / storage full: the choice just isn't remembered
  }
}

/** Radio-group arrow keys: Left/Up go back, Right/Down go forward, wrapping. Null for any other key. */
export function stepStyle(current: MapStyle, key: string): MapStyle | null {
  const d = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 0
  if (!d) return null
  const i = MAP_STYLES.findIndex((s) => s.value === current)
  return MAP_STYLES[(i + d + MAP_STYLES.length) % MAP_STYLES.length].value
}
