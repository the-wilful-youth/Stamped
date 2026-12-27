import { useVisitMeta } from '../constellation/visitMeta'

const card = 'rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]'
const TOP = 10

/** Your most used visit tags. Same bar recipe as the Stats page; renders nothing until a visit is tagged. */
export default function TagStats() {
  const tags = useVisitMeta().data?.tags ?? []
  if (tags.length === 0) return null
  const top = tags.slice(0, TOP)
  const max = top[0][1]
  return (
    <section aria-labelledby="tag-stats" className={`mt-6 ${card}`}>
      <h2 id="tag-stats" className="text-sm font-medium text-muted">Top tags</h2>
      <p className="mt-1 text-xs text-muted">How many visits carry each tag. A visit with several tags counts once for each.</p>
      <ul className="mt-4 space-y-2.5">
        {top.map(([tag, n]) => (
          <li key={tag} className="grid grid-cols-[minmax(0,9rem)_1fr_6rem] items-center gap-3 text-sm">
            <span className="break-words text-text">{tag}</span>
            <span aria-hidden className="h-2 overflow-hidden rounded-full bg-elevated">
              <span className="block h-full rounded-full bg-visited" style={{ width: `${(n / max) * 100}%` }} />
            </span>
            <span className="text-right tabular-nums text-muted">{n.toLocaleString('en-IN')} {n === 1 ? 'visit' : 'visits'}</span>
          </li>
        ))}
      </ul>
      {tags.length > TOP && <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Showing your {TOP} most used of {tags.length} tags.</p>}
    </section>
  )
}
