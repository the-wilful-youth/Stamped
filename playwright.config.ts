import { defineConfig, devices } from '@playwright/test'
import { AUTH_FILE } from './e2e/helpers.ts'

// Lets E2E_EMAIL / E2E_PASSWORD live in .env.local beside the Supabase keys; shell variables still win.
try {
  process.loadEnvFile('.env.local')
} catch {
  // no .env.local (e.g. CI): use the shell environment only
}

// Computed here, after .env.local is loaded (imports run before the code above).
const signedIn = Boolean(process.env.E2E_EMAIL && process.env.E2E_PASSWORD)

export default defineConfig({
  testDir: 'e2e',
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
    { name: 'setup', testMatch: 'auth.setup.ts' },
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
