import { computeMilestones } from '../../domain/milestones'
import type { StatsData } from './queries'

export default function Milestones({ s }: { s: StatsData }) {
  const milestones = computeMilestones(s)
  const earnedCount = milestones.filter((m) => m.earned).length
  return (
    <section aria-labelledby="milestones-title" className="mt-6 rounded-2xl bg-surface p-6 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="milestones-title" className="text-sm font-medium text-muted">Passport stamps</h2>
        <span className="text-xs text-muted tabular-nums">{earnedCount} of {milestones.length} earned</span>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {milestones.map((m) => (
          <li
            key={m.id}
            className={`rounded-xl px-3.5 py-3 text-center shadow-[inset_0_0_0_1px_var(--color-line)] ${
              m.earned ? 'bg-elevated text-text' : 'bg-bg/40 text-muted opacity-65'
            }`}
          >
            <span
              aria-hidden
              className={`mx-auto mb-2 grid size-7 place-items-center rounded-full border text-xs ${
                m.earned ? 'border-sacred/60 text-sacred' : 'border-dashed border-line text-muted'
              }`}
            >
              {m.earned ? '◆' : '◇'}
            </span>
            <p className="font-display text-base leading-tight">{m.title}</p>
            <p className="mt-1 text-xs text-muted">{m.hint}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
