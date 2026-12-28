import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { listProgress } from '../../domain/progress'
import { segmentClass } from '../constellation/labels'
import Progress from './Progress'
import MyListsSection from '../mylists/MyListsSection'
import { useFollows, useHotLists, useLinkedDestinations, useToggleFollow, type HotList } from './queries'

type CategoryFilter = 'all' | 'sacred' | 'other' | 'following'

export default function HotListsPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'hot-lists' ? 'hot-lists' : 'my-lists'
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')

  const lists = useHotLists()
  const mine = useLinkedDestinations()
  const follows = useFollows()
  const toggle = useToggleFollow()
  const followed = useMemo(() => follows.data ?? new Set<string>(), [follows.data])
  const all = useMemo(() => lists.data ?? [], [lists.data])
  const followedLists = all.filter((l) => followed.has(l.id))
  const totalUniqueSites = useMemo(() => new Set(all.flatMap((l) => l.placeIds.map((p) => p.id))).size, [all])

  // Followed lists first when browsing recommendations; within each group, catalogue order.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...all]
      .filter((l) => {
        if (category === 'following' && !followed.has(l.id)) return false
        if ((category === 'sacred' || category === 'other') && l.kind !== category) return false
        if (q && !`${l.name} ${l.description ?? ''} ${l.source}`.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => Number(followed.has(b.id)) - Number(followed.has(a.id)))
  }, [all, category, followed, query])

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
              : 'Recommended pilgrimage and heritage circuits. Sites you visit count toward every list they belong to.'}
          </p>
        </div>
        <div role="group" aria-label="Show" className="card inline-flex rounded-lg p-1">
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
              <Link to="/seal-book" className="ml-auto rounded text-sm text-muted underline underline-offset-4 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited">
                Seal Book
              </Link>
              <button
                type="button"
                onClick={() => setParams({ tab: 'hot-lists' })}
                className="rounded text-sm text-muted underline underline-offset-4 outline-none hover:text-text focus-visible:ring-2 focus-visible:ring-visited"
              >
                Browse recommendations
              </button>
            </div>
            {followedLists.length === 0 ? (
              <div className="card mt-4 rounded-2xl p-6">
                <p className="text-sm text-muted">
                  You aren't following any Hot Lists yet. Pick from curated recommendations like 12 Jyotirlingas, Char Dham, 51 Shakti Peethas, or UNESCO World Heritage Sites.
                </p>
                <button
                  type="button"
                  onClick={() => setParams({ tab: 'hot-lists' })}
                  className="mt-4 rounded-lg bg-elevated px-3.5 py-2 text-sm font-medium text-text shadow-[inset_0_1px_0_#ffffff10,inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors"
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
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter lists">
              {([
                ['all', 'All'],
                ['sacred', 'Sacred'],
                ['other', 'Heritage'],
                ['following', `Following (${followedLists.length})`],
              ] as [CategoryFilter, string][]).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={category === key}
                  onClick={() => setCategory(key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors ${
                    category === key
                      ? 'bg-elevated font-medium text-text shadow-[inset_0_1px_0_#ffffff14,inset_0_0_0_1px_#ffffff28]'
                      : 'text-muted shadow-[inset_0_0_0_1px_var(--color-line)] hover:text-text'
                  }`}
                >
                  {key === 'sacred' && <span aria-hidden className="size-1.5 rotate-45 bg-sacred" />}
                  {key === 'other' && <span aria-hidden className="size-1.5 rounded-full bg-visited" />}
                  {label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 fill-none stroke-muted stroke-[1.5]">
                <circle cx="7" cy="7" r="4.75" />
                <path d="m10.5 10.5 3 3" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter lists…"
                aria-label="Filter Hot Lists"
                className="w-full rounded-lg bg-surface py-1.5 pl-8 pr-3 text-sm text-text placeholder:text-muted shadow-[inset_0_0_0_1px_var(--color-line)] outline-none focus-visible:ring-2 focus-visible:ring-visited"
              />
            </div>
          </div>

          <p className="mt-4 text-xs text-muted tabular-nums">
            Showing {filtered.length} of {all.length} lists · {totalUniqueSites} unique sites
          </p>

          {filtered.length === 0 ? (
            <div className="card mt-4 rounded-2xl p-6 text-sm text-muted">
              No lists match your filter.{' '}
              <button type="button" onClick={() => { setQuery(''); setCategory('all') }} className="underline underline-offset-4 hover:text-text">
                Clear filters
              </button>
            </div>
          ) : (
            <ul className="panel-in mt-4 grid gap-5 sm:grid-cols-2">
              {filtered.map(renderCard)}
            </ul>
          )}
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
  const isSacred = l.kind === 'sacred'
  return (
    <li className="card-interactive group flex h-full flex-col rounded-2xl p-6">
      <div>
        <div className="flex items-start justify-between gap-4">
          <h2 className="min-w-0 font-display text-2xl leading-snug">
            <Link to={`/hot-lists/${l.slug}`} className="inline-flex items-baseline gap-2 rounded outline-none focus-visible:ring-2 focus-visible:ring-visited">
              <span>{l.name}</span>
              <span aria-hidden className="text-base text-muted opacity-0 motion-safe:transition-all group-hover:translate-x-0.5 group-hover:opacity-100">→</span>
            </Link>
          </h2>
          <button
            type="button"
            aria-pressed={following}
            aria-label={`Follow ${l.name}`}
            disabled={busy}
            onClick={onToggle}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60 motion-safe:transition-colors ${
              following
                ? 'bg-white/[0.1] text-text shadow-[inset_0_1px_0_#ffffff14,inset_0_0_0_1px_#ffffff24]'
                : 'text-muted shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-white/[0.05] hover:text-text'
            }`}
          >
            {following ? 'Following' : 'Follow'}
          </button>
        </div>
        {l.description && <p className="mt-2.5 text-sm leading-relaxed text-muted">{l.description}</p>}
      </div>
      <div className="mt-auto pt-5">
        <p className="flex items-center gap-2 text-xs text-muted">
          <span
            aria-hidden
            className={`size-1.5 shrink-0 ${isSacred ? 'rotate-45 bg-sacred' : 'rounded-full bg-visited'}`}
          />
          <span className="shrink-0 whitespace-nowrap font-medium text-text/80 tabular-nums">
            {l.placeIds.length} sites
          </span>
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
