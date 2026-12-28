import { createBrowserRouter, Navigate, RouterProvider, useRouteError } from 'react-router'
import Shell from './app/Shell'
import SettingsPage from './app/SettingsPage'
import PageLoading from './app/PageLoading'
import NotFoundPage from './app/NotFoundPage'
import { Suspense, lazy, type ReactNode } from 'react'
// Lazy: keeps MapLibre (~300 KB gzip) out of the sign-in screen's download.
const ConstellationPage = lazy(() => import('./features/constellation/ConstellationPage'))
const DestinationPage = lazy(() => import('./features/destinations/DestinationPage'))
const ToVisitPage = lazy(() => import('./features/wishlist/ToVisitPage'))
const JourneysPage = lazy(() => import('./features/trips/JourneysPage'))
const TripPage = lazy(() => import('./features/trips/TripPage'))
const MemoriesPage = lazy(() => import('./features/memories/MemoriesPage'))
const HotListsPage = lazy(() => import('./features/hotlists/HotListsPage'))
const HotListPage = lazy(() => import('./features/hotlists/HotListPage'))
const StatsPage = lazy(() => import('./features/stats/StatsPage'))
const SealBookPage = lazy(() => import('./features/sealbook/SealBookPage'))

const page = (el: ReactNode) => <Suspense fallback={<PageLoading />}>{el}</Suspense>

const router = createBrowserRouter([
  {
    element: <Shell />,
    errorElement: <RouteError />, // the router catches page crashes itself, so the app's ErrorBoundary never sees them
    children: [
      { path: '/', element: page(<ConstellationPage />) },
      { path: '/places/:id', element: page(<DestinationPage />) },
      { path: '/to-visit', element: page(<ToVisitPage />) },
      { path: '/journeys', element: page(<JourneysPage />) },
      { path: '/journeys/:id', element: page(<TripPage />) },
      { path: '/memories', element: page(<MemoriesPage />) },
      { path: '/hot-lists', element: page(<HotListsPage />) },
      { path: '/hot-lists/:slug', element: page(<HotListPage />) },
      { path: '/stats', element: page(<StatsPage />) },
      { path: '/seal-book', element: page(<SealBookPage />) },
      { path: '/settings', element: <SettingsPage /> },
      { path: '/sacred', element: <Navigate to="/hot-lists" replace /> }, // old tab name; keeps bookmarks working
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

function RouteError() {
  const error = useRouteError()
  return (
    <main role="alert" className="grid h-full place-items-center p-6">
      <div className="max-w-md text-center">
        <h1 className="font-display text-3xl">Something went wrong</h1>
        <p className="mt-3 text-muted">Your places are safe; this is a display problem. Reloading usually fixes it.</p>
        {error instanceof Error && <p className="mt-3 break-words text-xs text-muted">{error.message}</p>}
        <button type="button" onClick={() => window.location.reload()} className="mt-6 rounded-lg bg-text px-4 py-2.5 font-medium text-bg outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-visited focus-visible:ring-offset-2 focus-visible:ring-offset-bg">
          Reload
        </button>
      </div>
    </main>
  )
}

/** Everything behind sign-in. Its own chunk, so the sign-in screen doesn't download the router. */
export default function AppRoutes() {
  return <RouterProvider router={router} />
}
