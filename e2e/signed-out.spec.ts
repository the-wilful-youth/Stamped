import { expect, test } from './helpers.ts'

test('sign-in page renders', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Stamped: your private travel atlas')
  await expect(page.getByRole('heading', { level: 1, name: 'Stamped' })).toBeAttached()
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  const form = page.getByRole('form', { name: 'Sign in with email' })
  await expect(form.getByLabel('Email')).toBeVisible()
  await expect(form.getByLabel('Password')).toBeVisible()
  await expect(form.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
})

test('switching to sign-up and reset changes the form', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create an account' }).click()
  await expect(page.getByRole('form', { name: 'Create an account' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.getByRole('button', { name: 'Forgot password?' }).click()
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible()
  await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0)
})

test('privacy page opens signed out and links to terms', async ({ page }) => {
  await page.goto('/privacy')
  await expect(page).toHaveTitle('Privacy · Stamped')
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible()
  await page.getByRole('link', { name: 'Terms of use' }).click()
  await expect(page).toHaveURL('/terms')
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeVisible()
})

test('terms page opens signed out and links to privacy', async ({ page }) => {
  await page.goto('/terms')
  await expect(page).toHaveTitle('Terms of use · Stamped')
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of use' })).toBeVisible()
  await page.getByRole('link', { name: 'Privacy page' }).click()
  await expect(page).toHaveURL('/privacy')
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible()
})

test('an app route signed out shows sign-in, not a crash', async ({ page }) => {
  await page.goto('/journeys')
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
})
