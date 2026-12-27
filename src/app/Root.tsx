import { Suspense, lazy } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ErrorBoundary from './ErrorBoundary'
import PageLoading from './PageLoading'

// Loaded lazily so a missing Supabase config shows the message below instead of crashing to a blank page.
const App = lazy(() => import('../App.tsx'))
const configured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)

function SetupNeeded() {
  return (
    <main className="grid h-full place-items-center p-6">
      <div className="max-w-md">
        <h1 className="font-display text-3xl">Supabase isn't configured</h1>
        <p className="mt-3 text-muted">
          Copy <code className="text-text">.env.example</code> to <code className="text-text">.env.local</code>, fill in your project URL and anon key
          (Supabase → Project Settings → API), then restart <code className="text-text">npm run dev</code>.
        </p>
        <p className="mt-3 text-sm text-muted">Full steps are in the README under "Supabase (hosted) and Google sign-in".</p>
      </div>
    </main>
  )
}

// Data only changes when this user edits it, and every edit invalidates its queries, so a minute of freshness
// stops refetching everything on each tab switch or page revisit without showing stale results after edits.
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } })

export default function Root() {
  if (!configured) return <SetupNeeded />
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Suspense fallback={<PageLoading />}>
          <App />
        </Suspense>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
