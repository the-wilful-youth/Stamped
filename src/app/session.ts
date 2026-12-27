import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'

export const SessionContext = createContext<Session | null>(null)

/** The signed-in session. Only usable inside AuthGate, where it is never null. */
export function useSession(): Session {
  return useContext(SessionContext)!
}
