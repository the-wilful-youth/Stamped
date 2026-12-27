export type Priority = 1 | 2 | 3 | null

export const priorityLabel = (p: Priority) => (p === 1 ? 'High' : p === 2 ? 'Medium' : p === 3 ? 'Low' : 'Unset')

/** Buckets items High → Medium → Low → Unset, names A–Z inside each; empty buckets are dropped. */
export function groupByPriority<T extends { priority: Priority; name: string }>(items: T[]) {
  const order: Priority[] = [1, 2, 3, null]
  return order
    .map((priority) => ({ priority, items: items.filter((i) => i.priority === priority).sort((a, b) => a.name.localeCompare(b.name)) }))
    .filter((g) => g.items.length > 0)
}
