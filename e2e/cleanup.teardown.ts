import { createClient } from '@supabase/supabase-js'
import { NO_CREDENTIALS, expect, hasCredentials, test } from './helpers.ts'

// The UI can only archive a place ("Remove from map"), so every run that adds one leaves a row behind. After the
// signed-in tests (pass or fail), delete the test account's archived places for good; their visits cascade.
// Only ever the account in E2E_EMAIL, which must be a dedicated test account.
test('delete the test account’s archived places', async () => {
  test.skip(!hasCredentials, NO_CREDENTIALS)
  const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!, { auth: { persistSession: false } })
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_PASSWORD! })
  expect(signInError).toBeNull()
  const { error } = await supabase.from('destinations').delete().not('archived_at', 'is', null)
  expect(error).toBeNull()
  const { count } = await supabase.from('destinations').select('*', { count: 'exact', head: true }).not('archived_at', 'is', null)
  expect(count).toBe(0)
  await supabase.auth.signOut()
})
