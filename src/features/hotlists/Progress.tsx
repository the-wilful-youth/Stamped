/** Thin bar plus the same fact in words, so it never relies on the bar alone. */
export default function Progress({ visited, total, label }: { visited: number; total: number; label: string }) {
  const pct = total ? Math.round((visited / total) * 100) : 0
  return (
    <div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={visited}
        aria-valuetext={`${visited} of ${total} visited`}
        className="h-1.5 overflow-hidden rounded-full bg-elevated shadow-[inset_0_0_0_1px_var(--color-line)]"
      >
        <div
          className={`h-full rounded-full motion-safe:transition-[width] ${pct === 100 ? 'bg-sacred' : 'bg-visited'}`}
          style={{ width: `${total ? (visited / total) * 100 : 0}%` }}
        />
      </div>
      <p className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted tabular-nums">
        <span>{visited} of {total} visited</span>
        {total > 0 && <span className={pct === 100 ? 'font-medium text-sacred' : ''}>{pct}%</span>}
      </p>
    </div>
  )
}
