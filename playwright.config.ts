import { defineConfig, devices } from '@playwright/test'
// helpers.ts loads .env.local (E2E_EMAIL / E2E_PASSWORD) as it is imported.
import { AUTH_FILE, hasCredentials as signedIn } from './e2e/helpers.ts'

export default defineConfig({
  testDir: 'e2e',
  // The tests talk to a remote Supabase (Mumbai); saves occasionally take longer than Playwright's 5 s default.
  expect: { timeout: 10_000 },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    // The installed Google Chrome, so no Playwright browser download is needed.
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'signed-out', testMatch: 'signed-out.spec.ts' },
    { name: 'setup', testMatch: 'auth.setup.ts', teardown: 'cleanup' },
    { name: 'cleanup', testMatch: 'cleanup.teardown.ts' }, // runs after everything that depends on setup
    {
      name: 'signed-in',
      testMatch: 'signed-in.spec.ts',
      dependencies: ['setup'],
      use: { storageState: signedIn ? AUTH_FILE : undefined },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
})
