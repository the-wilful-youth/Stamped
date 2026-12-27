// Shared control styles, same recipe as constellation/PreviewPanel.
export const btn = 'rounded-lg px-3.5 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60 motion-safe:transition-colors'
export const primaryBtn = `${btn} bg-visited font-medium text-bg hover:opacity-90`
export const quietBtn = `${btn} bg-elevated text-text shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-white/[0.08]`
export const field = 'rounded-lg bg-elevated px-3 py-2 text-sm text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-visited'
export const card = 'rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]'
export const sectionTitle = 'text-xs font-medium uppercase tracking-wider text-muted'

/** "2 Oct 2026 – 9 Oct 2026", "From 2 Oct 2026", or "No dates". Trip dates are plans or ranges, never visit dates. */
export function tripDates(start: string | null, end: string | null) {
  const f = (d: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`))
  if (start && end) return start === end ? f(start) : `${f(start)} – ${f(end)}`
  if (start) return `From ${f(start)}`
  if (end) return `Until ${f(end)}`
  return 'No dates'
}
