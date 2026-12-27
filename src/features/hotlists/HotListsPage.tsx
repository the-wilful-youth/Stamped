import { Link, useSearchParams } from 'react-router'
import { listProgress } from '../../domain/progress'
import { segmentClass } from '../constellation/labels'
import Progress from './Progress'
import MyListsSection from '../mylists/MyListsSection'
import { useFollows, useHotLists, useLinkedDestinations, useToggleFollow, type HotList } from './queries'

export default function HotListsPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'hot-lists' ? 'hot-lists' : 'my-lists'

  const lists = useHotLists()
  const mine = useLinkedDestinations()
  const follows = useFollows()
  const toggle = useToggleFollow()
  const followed = follows.data ?? new Set<string>()
  const all = lists.data ?? []
  const followedLists = all.filter((l) => followed.has(l.id))
  // Followed lists first when browsing recommendations; within each group, catalogue order.
  const sorted = [...all].sort((a, b) => Number(followed.has(b.id)) - Number(followed.has(a.id)))

  const renderCard = (l: HotList) => (
    <ListCard
      key={l.id}
      list={l}
      visited={listProgress(l.placeIds, mine.data ?? []).visited.length}
      saved={l.placeIds.some((p) => mine.data?.some((d) => d.placeId === p.id))}
      following={followed.has(l.id)}
      busy={toggle.isPending && toggle.variables?.collectionId === l.id}
      onToggle={() => toggle.mutate({ collectionId: l.id, follow: !followed.has(l.id) })}
    />
  )

  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:px-10 md:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-4xl">My Lists</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            {tab === 'my-lists'
              ? 'Your own checklists and any recommended Hot Lists you follow.'
              : 'Recommended pilgrimage circuits you can follow. Sites you visit count toward every list they belong to.'}
          </p>
        </div>
        <div role="group" aria-label="Show" className="inline-flex rounded-lg bg-surface p-1 shadow-[inset_0_0_0_1px_var(--color-line)]">
          <button type="button" aria-pressed={tab === 'my-lists'} onClick={() => setParams({})} className={segmentClass(tab === 'my-lists')}>
            My lists
          </button>
          <button type="button" aria-pressed={tab === 'hot-lists'} onClick={() => setParams({ tab: 'hot-lists' })} className={segmentClass(tab === 'hot-lists')}>
            Hot Lists
          </button>
        </div>
      </div>

      {tab === 'my-lists' ? (
        <div className="mt-8 space-y-12">
          <MyListsSection embedded />

          <section aria-labelledby="followed-lists">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="followed-lists" className="font-display text-2xl">Followed Hot Lists</h2>
              <button
                type="button"
                onClick={() => setParams({ tab: 'hot-lists' })}
                className="rounded text-sm text-muted underline underline-offset-4 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited"
              >
                Browse recommendations
              </button>
            </div>
            {followedLists.length === 0 ? (
              <div className="mt-4 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
                <p className="text-sm text-muted">
                  You aren't following any Hot Lists yet. Pick from curated recommendations like 12 Jyotirlingas, Char Dham, or Ashtavinayak.
                </p>
                <button
                  type="button"
                  onClick={() => setParams({ tab: 'hot-lists' })}
                  className="mt-4 rounded-lg bg-elevated px-3.5 py-2 text-sm font-medium text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors"
                >
                  Explore Hot Lists
                </button>
              </div>
            ) : (
              <ul className="mt-4 grid gap-5 sm:grid-cols-2">
                {followedLists.map(renderCard)}
              </ul>
            )}
          </section>
        </div>
      ) : lists.isPending ? (
        <p className="mt-8 text-sm text-muted">Loading…</p>
      ) : lists.isError ? (
        <p role="alert" className="mt-8 text-sm text-wishlist">Couldn't load the lists. Try reloading.</p>
      ) : (
        <div className="mt-8">
          <p className="text-xs text-muted tabular-nums">
            {sorted.length} recommended lists
          </p>
          <ul className="mt-4 grid gap-5 sm:grid-cols-2">
            {sorted.map(renderCard)}
          </ul>
        </div>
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
    <li className="flex h-full flex-col rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <div>
        <div className="flex items-start justify-between gap-4">
          <h2 className="min-w-0 font-display text-2xl leading-snug">
            <Link to={`/hot-lists/${l.slug}`} className="rounded outline-none hover:underline hover:decoration-text/50 hover:decoration-1 hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-visited">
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
        {l.description && <p className="mt-2 text-sm leading-relaxed text-muted">{l.description}</p>}
      </div>
      <div className="mt-auto pt-5">
        <p className="flex items-center gap-2 text-xs text-muted">
          <span aria-hidden className="size-1.5 shrink-0 rotate-45 bg-sacred" />
          <span className="shrink-0 whitespace-nowrap tabular-nums">{l.placeIds.length} sites</span>
          <span aria-hidden className="shrink-0">·</span>
          <span className="min-w-0 truncate" title={l.source}>{l.source}</span>
        </p>
        {saved && (
          <div className="mt-4">
            <Progress visited={visited} total={l.placeIds.length} label={`${l.name} progress`} />
          </div>
        )}
      </div>
    </li>
  )
}
