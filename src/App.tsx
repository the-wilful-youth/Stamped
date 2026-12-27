import { Suspense, lazy } from 'react'
import AuthGate from './app/AuthGate'
import PageLoading from './app/PageLoading'

const loadRoutes = () => import('./AppRoutes')
const AppRoutes = lazy(loadRoutes)
// A saved Supabase session means this visitor will skip sign-in: fetch the app now instead of after the session check.
if (Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.endsWith('-auth-token'))) void loadRoutes()

export default function App() {
  return (
    <AuthGate>
      <Suspense fallback={<PageLoading />}>
        <AppRoutes />
      </Suspense>
    </AuthGate>
  )
}
