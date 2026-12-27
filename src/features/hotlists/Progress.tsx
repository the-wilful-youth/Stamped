/** Thin bar plus the same fact in words, so it never relies on the bar alone. */
export default function Progress({ visited, total, label }: { visited: number; total: number; label: string }) {
  return (
    <div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={visited}
        aria-valuetext={`${visited} of ${total} visited`}
        className="h-1 overflow-hidden rounded-full bg-elevated shadow-[inset_0_0_0_1px_var(--color-line)]"
      >
        <div className="h-full rounded-full bg-visited motion-safe:transition-[width]" style={{ width: `${total ? (visited / total) * 100 : 0}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-muted tabular-nums">
        {visited} of {total} visited
      </p>
    </div>
  )
}
