import { Link } from 'react-router'
import { listProgress } from '../../domain/progress'
import Progress from './Progress'
import { useFollows, useHotLists, useLinkedDestinations, useToggleFollow, type HotList } from './queries'

export default function HotListsPage() {
  const lists = useHotLists()
  const mine = useLinkedDestinations()
  const follows = useFollows()
  const toggle = useToggleFollow()
  const followed = follows.data ?? new Set<string>()
  // Followed lists first; within each group, the catalogue order.
  const sorted = [...(lists.data ?? [])].sort((a, b) => Number(followed.has(b.id)) - Number(followed.has(a.id)))

  return (
    <div className="mx-auto max-w-4xl p-6 md:p-10">
      <h1 className="font-display text-4xl">Hot Lists</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
        Pilgrimage circuits you can follow like a tag. Sites you've visited count toward every list they belong to.
      </p>

      {lists.isPending ? (
        <p className="mt-8 text-sm text-muted">Loading…</p>
      ) : lists.isError ? (
        <p role="alert" className="mt-8 text-sm text-wishlist">Couldn't load the lists. Try reloading.</p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {sorted.map((l) => (
            <ListCard
              key={l.id}
              list={l}
              visited={listProgress(l.placeIds, mine.data ?? []).visited.length}
              saved={l.placeIds.some((p) => mine.data?.some((d) => d.placeId === p.id))}
              following={followed.has(l.id)}
              busy={toggle.isPending && toggle.variables?.collectionId === l.id}
              onToggle={() => toggle.mutate({ collectionId: l.id, follow: !followed.has(l.id) })}
            />
          ))}
        </ul>
      )}

      {toggle.isError && (
        <p role="alert" className="mt-4 rounded-lg bg-wishlist/10 px-3 py-2 text-sm text-wishlist">
          Couldn't update: {toggle.error.message}
        </p>
      )}
    </div>
  )
}

interface CardProps {
  list: HotList
  visited: number
  saved: boolean
  following: boolean
  busy: boolean
  onToggle: () => void
}

function ListCard({ list: l, visited, saved, following, busy, onToggle }: CardProps) {
  return (
    <li className="flex flex-col rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-2xl leading-tight">
          <Link to={`/hot-lists/${l.slug}`} className="rounded outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-visited">
            {l.name}
          </Link>
        </h2>
        <button
          type="button"
          aria-pressed={following}
          aria-label={`Follow ${l.name}`}
          disabled={busy}
          onClick={onToggle}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60 motion-safe:transition-colors ${
            following ? 'bg-elevated font-medium text-text shadow-[inset_0_0_0_1px_var(--color-line)]' : 'text-muted shadow-[inset_0_0_0_1px_var(--color-line)] hover:text-text'
          }`}
        >
          {following ? 'Following' : 'Follow'}
        </button>
      </div>
      {l.description && <p className="mt-1.5 text-sm text-muted">{l.description}</p>}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
        <span aria-hidden className="size-1.5 rotate-45 bg-sacred" />
        <span className="tabular-nums">{l.placeIds.length} sites</span>
        <span aria-hidden>·</span>
        <span className="truncate" title={l.source}>{l.source}</span>
      </p>
      {saved && (
        <div className="mt-auto pt-4">
          <Progress visited={visited} total={l.placeIds.length} label={`${l.name} progress`} />
        </div>
      )}
    </li>
  )
}
