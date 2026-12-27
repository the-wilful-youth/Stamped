import { NavLink, Outlet } from 'react-router'

const links = [
  { to: '/', label: 'My Constellation', short: 'Map' },
  { to: '/to-visit', label: 'To Visit', short: 'To Visit' },
  { to: '/journeys', label: 'Journeys', short: 'Journeys' },
  { to: '/memories', label: 'Memories', short: 'Memories' },
  { to: '/sacred', label: 'Sacred India', short: 'Sacred' },
  { to: '/stats', label: 'Statistics', short: 'Stats' },
  { to: '/settings', label: 'Settings', short: 'Settings' },
]

// Active state = bold + bright text + an indicator bar, so it doesn't rely on colour alone.
const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'relative block rounded px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited',
    'motion-safe:transition-colors',
    isActive
      ? 'font-semibold text-text before:absolute before:bg-visited before:rounded-full max-md:before:inset-x-3 max-md:before:top-0 max-md:before:h-0.5 md:before:inset-y-2 md:before:left-0 md:before:w-0.5'
      : 'text-muted hover:text-text',
  ].join(' ')

export default function Shell() {
  return (
    <div className="flex h-full flex-col-reverse md:flex-row">
      <nav aria-label="Main" className="shrink-0 bg-surface md:w-52 md:py-6">
        <p className="hidden px-6 pb-6 text-lg font-semibold tracking-wide md:block">Stamped</p>
        <ul className="flex overflow-x-auto md:flex-col md:gap-1 md:px-3">
          {links.map((l) => (
            <li key={l.to} className="max-md:flex-1">
              <NavLink to={l.to} end={l.to === '/'} className={linkClass}>
                <span className="md:hidden whitespace-nowrap text-center block text-xs">{l.short}</span>
                <span className="hidden md:inline">{l.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main className="relative min-h-0 flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
