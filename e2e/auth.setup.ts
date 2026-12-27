import { AUTH_FILE, NO_CREDENTIALS, hasCredentials, signIn, test } from './helpers.ts'

test('sign in once and save the session', async ({ page }) => {
  test.skip(!hasCredentials, NO_CREDENTIALS)
  await signIn(page, process.env.E2E_EMAIL!, process.env.E2E_PASSWORD!)
  await page.context().storageState({ path: AUTH_FILE })
})
