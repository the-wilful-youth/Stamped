import { test as base, expect, type Page } from '@playwright/test'

export { expect }

// Loaded here, not in playwright.config.ts: the config imports this file, so imports run before its own code,
// and hasCredentials below is cached at first import. Shell variables still win.
try {
  process.loadEnvFile('.env.local')
} catch {
  // no .env.local (e.g. CI): use the shell environment only
}

export const AUTH_FILE = 'e2e/.auth/user.json'
export const hasCredentials = Boolean(process.env.E2E_EMAIL && process.env.E2E_PASSWORD)
export const NO_CREDENTIALS = 'Set E2E_EMAIL and E2E_PASSWORD (a dedicated test account) to run signed-in tests'

/** `test` that fails any test whose page threw an uncaught error, so every spec checks this for free. */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, provide) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await provide(errors)
      expect(errors, 'uncaught page errors').toEqual([])
    },
    { auto: true },
  ],
})

export const mainNav = (page: Page) => page.getByRole('navigation', { name: 'Main' })

/** Signs in through the email form and waits for the app shell. */
export async function signIn(page: Page, email: string, password: string) {
  await page.goto('/')
  const form = page.getByRole('form', { name: 'Sign in with email' })
  await form.getByLabel('Email').fill(email)
  await form.getByLabel('Password').fill(password)
  await form.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(mainNav(page)).toBeVisible({ timeout: 20_000 })
}
