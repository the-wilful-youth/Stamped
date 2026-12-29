import { supabase } from './supabase'

type Kind = 'render' | 'error' | 'rejection'

/** The page's path with share tokens and handles removed, so a report never carries a link that opens someone's atlas. */
export function safePath(path: string): string {
  return path.replace(/^\/(atlas|share|u)\/[^/?#]+/, '/$1/[redacted]').slice(0, 200)
}

const MAX_PER_PAGE_LOAD = 10
const seen = new Set<string>()

/**
 * Records a crash for the signed-in user in public.client_errors (write-only; read in the Supabase dashboard).
 * Best effort and silent: reporting must never cause an error of its own. Signed out → nothing is sent.
 * shortcut: the cap is per page load in the browser; add a server-side limit if anyone floods it.
 */
export async function reportError(kind: Kind, err: unknown): Promise<void> {
  try {
    const message = (err instanceof Error ? err.message : String(err)).trim().slice(0, 500) || 'Unknown error'
    const key = `${kind}:${message}`
    if (seen.has(key) || seen.size >= MAX_PER_PAGE_LOAD) return
    seen.add(key)
    const { data } = await supabase.auth.getSession()
    if (!data.session) return
    await supabase.from('client_errors').insert({
      kind,
      message,
      stack: err instanceof Error && err.stack ? err.stack.slice(0, 4000) : null,
      path: safePath(window.location.pathname),
      user_agent: navigator.userAgent.slice(0, 300),
    })
  } catch {
    // never throw from the error reporter
  }
}

/** Uncaught errors and unhandled promise rejections anywhere in the app. Call once at startup. */
export function listenForErrors() {
  window.addEventListener('error', (e) => void reportError('error', e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => void reportError('rejection', e.reason))
}
