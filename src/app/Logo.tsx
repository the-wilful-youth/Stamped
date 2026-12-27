/** Stamped mark + wordmark, hidden from screen readers (pages name the app in their own heading). The mark is the same drawing as public/favicon.svg, minus the tile. */
export function Logo({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const lg = size === 'lg'
  return (
    <span aria-hidden="true" className={`flex items-center font-display italic ${lg ? 'flex-col gap-4 text-5xl' : 'gap-2.5 text-2xl'}`}>
      <svg viewBox="10 10 44 44" aria-hidden="true" className={`shrink-0 ${lg ? 'size-14' : 'size-7'}`}>
        <path d="M40.45 13.87A20 20 0 1 0 50.13 23.55" fill="none" stroke="var(--color-visited)" strokeWidth="4" strokeLinecap="round" />
        <path d="M46.14 13.36L50.64 17.86L46.14 22.36L41.64 17.86Z" fill="var(--color-sacred)" />
        <path d="M32 20.5L34.7 29.3L43.5 32L34.7 34.7L32 43.5L29.3 34.7L20.5 32L29.3 29.3Z" fill="var(--color-text)" />
      </svg>
      Stamped
    </span>
  )
}
