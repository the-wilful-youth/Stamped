// Pure helpers for links Supabase emails send back into the app. Everything here reads the URL, an untrusted input.

/** Where email templates point: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=… */
export const CONFIRM_PATH = '/auth/confirm'

const LINK_TYPES = ['email', 'recovery', 'invite', 'email_change', 'magiclink'] as const
export type LinkType = (typeof LINK_TYPES)[number]
export interface ConfirmLink {
  tokenHash: string
  type: LinkType
}

/** The token in a confirm link; 'invalid' if it's our confirm path but malformed; null for any other URL. */
export function readConfirmLink(url: URL): ConfirmLink | 'invalid' | null {
  if (url.pathname !== CONFIRM_PATH) return null
  const tokenHash = url.searchParams.get('token_hash') ?? ''
  const type = url.searchParams.get('type') ?? ''
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(tokenHash) || !(LINK_TYPES as readonly string[]).includes(type)) return 'invalid'
  return { tokenHash, type: type as LinkType }
}

const URL_ERRORS: Record<string, string> = {
  otp_expired: 'That email link has expired or was already used (some email services open links to scan them). Request a new one below. If you were confirming your email, try signing in first: it may already be confirmed.',
  access_denied: 'Sign-in was cancelled.',
}

/** A readable message for an auth error Supabase put in a redirect URL (query or hash), or null. */
export function readUrlAuthError(url: URL): string | null {
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
  const get = (k: string) => url.searchParams.get(k) ?? hash.get(k)
  const code = get('error_code') ?? get('error')
  return (code && URL_ERRORS[code]) || get('error_description') || code
}
