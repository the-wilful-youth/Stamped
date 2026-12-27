import { createBrowserRouter, RouterProvider } from 'react-router'
import Shell from './app/Shell'
import Placeholder from './app/Placeholder'
import AuthGate from './app/AuthGate'
import SettingsPage from './app/SettingsPage'
import { Suspense, lazy } from 'react'
// Lazy: keeps MapLibre (~300 KB gzip) out of the sign-in screen's download.
const ConstellationPage = lazy(() => import('./features/constellation/ConstellationPage'))

const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: '/', element: <Suspense fallback={null}><ConstellationPage /></Suspense> },
      { path: '/to-visit', element: <Placeholder title="To Visit" /> },
      { path: '/journeys', element: <Placeholder title="Journeys" /> },
      { path: '/memories', element: <Placeholder title="Memories" /> },
      { path: '/sacred', element: <Placeholder title="Sacred India" /> },
      { path: '/stats', element: <Placeholder title="Statistics" /> },
      { path: '/settings', element: <SettingsPage /> },
    ],
  },
])

export default function App() {
  return (
    <AuthGate>
      <RouterProvider router={router} />
    </AuthGate>
  )
}
