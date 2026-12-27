export interface CommandItem {
  id: string
  group: 'Pages' | 'Places' | 'Journeys' | 'Hot Lists'
  label: string
  subtitle?: string
  to: string
  keywords?: string
}

const MAX_PER_GROUP = 6

/** Filters command palette items with case-insensitive substring matching, preserving group order. */
export function filterCommands(items: readonly CommandItem[], rawQuery: string): CommandItem[] {
  const q = rawQuery.trim().toLowerCase()
  const matched = q
    ? items.filter((item) => {
        const hay = `${item.label} ${item.subtitle ?? ''} ${item.group} ${item.keywords ?? ''}`.toLowerCase()
        return hay.includes(q)
      })
    : items

  const counts = new Map<CommandItem['group'], number>()
  const out: CommandItem[] = []
  for (const item of matched) {
    const c = counts.get(item.group) ?? 0
    if (c >= MAX_PER_GROUP) continue
    counts.set(item.group, c + 1)
    out.push(item)
  }
  return out
}

/** True when a keyboard event originated inside a text-entry control where global shortcuts must stay quiet. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}
