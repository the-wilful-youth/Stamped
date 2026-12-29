import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useDestinations } from '../features/constellation/queries'
import CommandPalette from './CommandPalette'
import OfflineBanner from './OfflineBanner'
import OfflineSync from '../features/hotlists/OfflineSync'
import BackupReminder from './BackupReminder'
import { ToastProvider } from './Toast'
import { useTitle } from './legal'
import { Logo } from './Logo'

interface NavItem {
  to: string
  label: string
  short: string
  icon: React.ReactNode
}

const iconProps = {
  'aria-hidden': true,
  viewBox: '0 0 20 20',
  className: 'size-4 shrink-0 fill-none stroke-current stroke-[1.5]',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

const links: NavItem[] = [
  {
    to: '/',
    label: 'My Constellation',
    short: 'Map',
    icon: (
      <svg {...iconProps}>
        <circle cx="10" cy="10" r="7" />
        <circle cx="7.5" cy="8" r="1" fill="currentColor" stroke="none" />
        <circle cx="12.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
        <path d="M8.3 8.6l3.4 2.3" opacity="0.55" />
      </svg>
    ),
  },
  {
    to: '/to-visit',
    label: 'To Visit',
    short: 'To Visit',
    icon: (
      <svg {...iconProps}>
        <path d="M5 3.5h10a1 1 0 0 1 1 1v12l-6-3.5-6 3.5v-12a1 1 0 0 1 1-1Z" />
      </svg>
    ),
  },
  {
    to: '/journeys',
    label: 'Journeys',
    short: 'Journeys',
    icon: (
      <svg {...iconProps}>
        <circle cx="5.5" cy="14.5" r="2" />
        <circle cx="14.5" cy="5.5" r="2" />
        <path d="M7.5 14.5h3a2.5 2.5 0 0 0 0-5h-1a2.5 2.5 0 0 1 0-5h3" />
      </svg>
    ),
  },
  {
    to: '/memories',
    label: 'Memories',
    short: 'Memories',
    icon: (
      <svg {...iconProps}>
        <rect x="3" y="4" width="14" height="12" rx="2" />
        <circle cx="7.5" cy="8.5" r="1.25" />
        <path d="m4 14 3.5-3.5 3 3 2.5-2.5L16 14" />
      </svg>
    ),
  },
  {
    to: '/hot-lists',
    label: 'My Lists',
    short: 'Lists',
    icon: (
      <svg {...iconProps}>
        <path d="m10 3 6 7-6 7-6-7 6-7Z" />
        <circle cx="10" cy="10" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    to: '/stats',
    label: 'Statistics',
    short: 'Stats',
    icon: (
      <svg {...iconProps}>
        <path d="M4 16h12" />
        <path d="M6.5 13.5v-4M10 13.5v-7M13.5 13.5v-2" />
      </svg>
    ),
  },
  {
    to: '/settings',
    label: 'Settings',
    short: 'Settings',
    icon: (
      <svg {...iconProps}>
        <circle cx="10" cy="10" r="2.5" />
        <path d="M10 3v1.8M10 15.2V17M3 10h1.8M15.2 10H17M5 5l1.3 1.3M13.7 13.7 15 15M15 5l-1.3 1.3M6.3 13.7 5 15" />
      </svg>
    ),
  },
]

// Active state = medium + bright text + an indicator bar, so it doesn't rely on colour alone.
const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-visited',
    'max-md:flex-col max-md:justify-center max-md:gap-1 max-md:px-2 max-md:py-2',
    'motion-safe:transition-colors',
    isActive
      ? 'font-medium text-text md:bg-white/[0.06] md:shadow-[inset_0_1px_0_#ffffff0d,inset_0_0_0_1px_var(--color-line)] before:absolute before:bg-visited before:rounded-full max-md:before:inset-x-3 max-md:before:top-0 max-md:before:h-0.5 md:before:inset-y-2 md:before:left-0 md:before:w-0.5'
      : 'text-muted hover:bg-white/[0.03] hover:text-text',
  ].join(' ')

// Detail pages are titled by their section; a page can't know a place's name before it loads, and that's fine for a tab.
const titleFor = (path: string) =>
  path.startsWith('/places/') ? 'Place' : path === '/' ? 'My Constellation' : links.find((l) => l.to !== '/' && path.startsWith(l.to))?.label ?? 'Page not found'

function AtlasSummary() {
  const { data: places = [] } = useDestinations()
  const stats = useMemo(() => {
    const visited = places.filter((p) => p.status === 'visited')
    const regions = new Set(visited.map((p) => p.region).filter(Boolean)).size
    const countries = new Set(visited.map((p) => p.countryCode).filter(Boolean)).size
    return { visited: visited.length, planned: places.filter((p) => p.status === 'planned').length, regions, countries }
  }, [places])

  return (
    <Link
      to="/stats"
      className="mt-auto hidden border-t border-line px-5 pt-4 pb-1 text-xs outline-none hover:bg-white/[0.02] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-visited md:block"
    >
      <p className="font-medium text-text tabular-nums">
        {stats.visited === 0 ? 'Your atlas awaits' : `${stats.visited} ${stats.visited === 1 ? 'place' : 'places'} visited`}
      </p>
      <p className="mt-1 text-muted tabular-nums">
        {stats.visited === 0
          ? 'Search or pick a Hot List'
          : `${stats.regions} ${stats.regions === 1 ? 'region' : 'regions'} · ${stats.countries} ${stats.countries === 1 ? 'country' : 'countries'}`}
      </p>
    </Link>
  )
}

export default function Shell() {
  useTitle(titleFor(useLocation().pathname))
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <ToastProvider>
    <div className="flex h-full flex-col-reverse md:flex-row">
      <nav aria-label="Main" className="shrink-0 border-line bg-surface max-md:border-t md:flex md:w-56 md:flex-col md:border-r md:py-6">
        <div className="hidden px-5 pb-6 md:block">
          <Logo />
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="mt-5 flex w-full items-center justify-between gap-2 rounded-lg bg-elevated px-3 py-2 text-xs text-muted shadow-[inset_0_1px_0_#ffffff0a,inset_0_0_0_1px_var(--color-line)] outline-none hover:text-text hover:shadow-[inset_0_1px_0_#ffffff14,inset_0_0_0_1px_#ffffff24] focus-visible:ring-2 focus-visible:ring-visited motion-safe:transition-all"
          >
            <span className="flex items-center gap-2">
              <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[1.5]">
                <circle cx="7" cy="7" r="4.75" />
                <path d="m10.5 10.5 3 3" strokeLinecap="round" />
              </svg>
              Quick jump
            </span>
            <kbd className="rounded bg-surface px-1.5 py-0.5 font-sans text-[11px] text-muted shadow-[inset_0_0_0_1px_var(--color-line)]">⌘K</kbd>
          </button>
        </div>
        <ul className="flex overflow-x-auto md:flex-col md:gap-0.5 md:px-3">
          {links.map((l) => (
            <li key={l.to} className="max-md:flex-1">
              <NavLink to={l.to} end={l.to === '/'} className={linkClass}>
                {l.icon}
                <span className="md:hidden whitespace-nowrap text-center block text-[11px]">{l.short}</span>
                <span className="hidden md:inline">{l.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
        <AtlasSummary />
      </nav>
      <main className="relative min-h-0 flex-1 overflow-auto">
        <Outlet />
        <OfflineBanner />
        <OfflineSync />
        <BackupReminder />
      </main>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
    </ToastProvider>
  )
}
