import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !anonKey) throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local')

// PKCE: the OAuth redirect carries a one-time code, not tokens in the URL.
export const supabase = createClient(url, anonKey, { auth: { flowType: 'pkce' } })
