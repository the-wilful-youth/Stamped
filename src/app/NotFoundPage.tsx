import { Link, useLocation, useNavigate } from 'react-router'

const quickLinks = [
  { to: '/to-visit', label: 'To Visit' },
  { to: '/journeys', label: 'Journeys' },
  { to: '/hot-lists', label: 'Hot Lists' },
  { to: '/memories', label: 'Memories' },
]

export default function NotFoundPage() {
  const { pathname } = useLocation()
  const navigate = useNavigate()

  return (
    <div className="grid min-h-full place-items-center p-6 md:p-10">
      <div className="panel-in w-full max-w-md rounded-2xl bg-surface p-8 text-center shadow-[inset_0_0_0_1px_var(--color-line),0_24px_60px_-16px_#000]">
        <div className="mx-auto flex flex-col items-center">
          <div className="relative grid size-20 place-items-center rounded-full bg-elevated shadow-[inset_0_0_0_1px_var(--color-line)]">
            <svg viewBox="10 10 44 44" aria-hidden="true" className="size-12 opacity-90">
              <path d="M40.45 13.87A20 20 0 1 0 50.13 23.55" fill="none" stroke="var(--color-visited)" strokeWidth="4" strokeLinecap="round" />
              <path d="M46.14 13.36L50.64 17.86L46.14 22.36L41.64 17.86Z" fill="var(--color-sacred)" />
              <path d="M32 20.5L34.7 29.3L43.5 32L34.7 34.7L32 43.5L29.3 34.7L20.5 32L29.3 29.3Z" fill="var(--color-text)" />
            </svg>
          </div>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-elevated px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-muted shadow-[inset_0_0_0_1px_var(--color-line)] tabular-nums">
            <span aria-hidden className="size-1.5 rotate-45 bg-sacred" />
            Error 404
          </p>
        </div>

        <h1 className="mt-4 font-display text-4xl leading-tight">Off the map</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          No page exists at{' '}
          <code className="break-all rounded bg-elevated px-1.5 py-0.5 text-xs text-text shadow-[inset_0_0_0_1px_var(--color-line)]">
            {pathname}
          </code>
          . It may have moved or been mistyped.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-2.5">
          <Link
            to="/"
            className="rounded-lg bg-visited px-4 py-2 text-sm font-medium text-bg outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-visited focus-visible:ring-offset-2 focus-visible:ring-offset-surface motion-safe:transition-opacity"
          >
            Back to your map
          </Link>
          <button
            type="button"
            onClick={() => void navigate(-1)}
            className="rounded-lg bg-elevated px-4 py-2 text-sm text-text shadow-[inset_0_0_0_1px_var(--color-line)] outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors"
          >
            Go back
          </button>
        </div>

        <div className="mt-7 border-t border-line pt-5">
          <p className="text-xs text-muted">Or jump to</p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
            {quickLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="rounded text-muted underline decoration-line underline-offset-4 outline-none hover:text-text hover:decoration-text/40 focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
