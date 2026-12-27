import { useState } from 'react'
import { Link } from 'react-router'
import { formatVisitDate } from '../../domain/dates'
import { onThisDay } from '../../domain/onThisDay'
import { useVisitsOf } from '../trips/queries'

/** A quiet card: past visits on today's date. Renders nothing when there are none. */
export default function OnThisDay() {
  const visits = useVisitsOf()
  const [today] = useState(() => new Date())
  const hits = onThisDay(visits.data ?? [], today)
  if (hits.length === 0) return null
  return (
    <section aria-labelledby="on-this-day" className="mt-6 rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <h2 id="on-this-day" className="text-sm font-medium text-muted">On this day</h2>
      <ul className="mt-2 space-y-1.5">
        {hits.map((v) => (
          <li key={v.id} className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="text-muted tabular-nums">{v.yearsAgo === 1 ? '1 year ago' : `${v.yearsAgo} years ago`}</span>
            <Link to={`/places/${v.place.id}`} className="rounded font-display text-lg text-text outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-visited">
              {v.place.name}
            </Link>
            <span className="text-xs text-muted">{formatVisitDate(v.startDate, v.precision)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
