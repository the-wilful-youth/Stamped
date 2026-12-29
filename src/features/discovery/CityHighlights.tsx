import { useMemo } from 'react'
import { Link } from 'react-router'
import { cityHighlights } from '../../domain/cityHighlights'
import Progress from '../hotlists/Progress'
import { useAddCatalogPlace, useCatalogLists, useLinkedDestinations } from '../hotlists/queries'

interface Props {
  name: string
  destinationId: string
}

/**
 * Optional "Highlights in <City>" checklist powered by places.city (migration 0036).
 * Never blocks marking a city as visited; shows X/Y progress and a gold Completed badge at 100%.
 */
export default function CityHighlights({ name, destinationId }: Props) {
  const lists = useCatalogLists()
  const linked = useLinkedDestinations()
  const add = useAddCatalogPlace()

  const summary = useMemo(
    () => (lists.data && linked.data ? cityHighlights({ name, destinationId }, lists.data, linked.data) : null),
    [name, destinationId, lists.data, linked.data],
  )

  if (!summary) return null

  return (
    <section aria-labelledby="city-highlights-title" className="mt-6 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="city-highlights-title" className="text-sm font-medium text-muted">
          Highlights in {summary.city}
        </h2>
        {summary.complete ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sacred/15 px-2.5 py-0.5 text-xs font-medium text-sacred">
            <span aria-hidden className="size-1.5 rotate-45 bg-sacred" />
            Completed
          </span>
        ) : (
          <span className="text-xs text-muted tabular-nums">
            Optional checklist · {summary.visitedCount} of {summary.total}
          </span>
        )}
      </div>

      <div className="mt-3 max-w-sm">
        <Progress visited={summary.visitedCount} total={summary.total} label={`${summary.city} highlights progress`} />
      </div>

      <ul className="mt-4 divide-y divide-line">
        {summary.items.map((item) => {
          const busy = add.isPending && add.variables?.placeId === item.id
          return (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className={`text-sm ${item.visited ? 'text-muted' : 'font-medium text-text'}`}>
                  {item.visited && <span aria-hidden className="mr-1.5 text-sacred">✓</span>}
                  {item.name}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {item.lists.map((l, i) => (
                    <span key={l.slug}>
                      {i > 0 && ', '}
                      <Link to={`/hot-lists/${l.slug}`} className="underline underline-offset-2 hover:text-text">
                        {l.name}
                      </Link>
                    </span>
                  ))}
                </p>
              </div>
              {!item.visited && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => add.mutate({ placeId: item.id, status: 'visited', date: null })}
                  className="shrink-0 whitespace-nowrap rounded-lg bg-elevated px-2.5 py-1 text-xs font-medium text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited disabled:opacity-60"
                >
                  {busy ? 'Saving…' : 'Mark visited'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {add.isError && <p role="alert" className="mt-3 text-xs text-wishlist">Couldn't save: {add.error.message}</p>}
    </section>
  )
}
