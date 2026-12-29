/// <reference lib="dom" /> // page.evaluate callbacks run in the browser
import { NO_CREDENTIALS, expect, hasCredentials, mainNav, test } from './helpers.ts'

// These tests write to whatever Supabase project .env.local points at. Each one removes what it adds.
test.skip(!hasCredentials, NO_CREDENTIALS)

const MAP_TIMEOUT = 30_000

test('map page loads with filters, legend and a list view', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('application', { name: /^Map of / })).toBeVisible({ timeout: MAP_TIMEOUT })
  const filters = page.getByRole('group', { name: 'Filter destinations' })
  for (const chip of ['Visited', 'Planned', 'Wishlist', 'Sacred']) await expect(filters.getByRole('button', { name: chip })).toBeVisible()
  await expect(page.getByText('Map legend')).toBeAttached()

  await page.getByRole('button', { name: 'List', exact: true }).click()
  await expect(page.getByRole('button', { name: 'List', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('application')).toHaveCount(0)
})

test('add a place by pin drop, open it, then remove it', async ({ page }) => {
  const name = `E2E ${Date.now()}`
  await page.goto('/')
  await expect(page.getByRole('application', { name: /^Map of / })).toBeVisible({ timeout: MAP_TIMEOUT })

  await page.getByRole('button', { name: 'Drop pin' }).click()
  await page.getByRole('button', { name: 'Pin the centre' }).click({ timeout: MAP_TIMEOUT })
  // The reverse lookup uses Photon, a free public service; its outages shouldn't fail this suite.
  const panel = page.getByRole('complementary', { name: 'New pin' })
  const lookupFailed = page.getByText(/Couldn't (identify a country|look up that spot)/)
  await expect(panel.or(lookupFailed)).toBeVisible({ timeout: 20_000 })
  if (await lookupFailed.isVisible()) test.skip(true, `Pin reverse lookup (Photon) failed: ${await lookupFailed.textContent()}`)

  await panel.getByLabel('Name').fill(name)
  await panel.getByRole('button', { name: "I've been here" }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible() // preview of the saved place

  await page.getByRole('button', { name: 'List', exact: true }).click()
  const row = page.getByRole('button', { name: new RegExp(`^${name}\\b`) })
  await expect(row).toBeVisible()
  await row.click()
  await page.getByRole('link', { name: 'Open details' }).click()
  await expect(page).toHaveURL(/\/places\//)
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your visits' })).toBeVisible()

  await page.getByRole('button', { name: 'Remove from map' }).click()
  await page.getByRole('group', { name: 'Confirm removal' }).getByRole('button', { name: 'Remove' }).click()
  await expect(page).toHaveURL('/')
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await expect(page.getByRole('button', { name: new RegExp(`^${name}\\b`) })).toHaveCount(0)
})

test('every nav item opens its page', async ({ page }) => {
  await page.goto('/')
  for (const label of ['My Constellation', 'To Visit', 'Journeys', 'Memories', 'My Lists', 'Statistics', 'Settings']) {
    await mainNav(page).getByRole('link', { name: label }).click()
    await expect(page.getByRole('heading', { level: 1, name: label })).toBeAttached({ timeout: 15_000 })
    await expect(page.getByRole('heading', { name: 'Something went wrong' })).toHaveCount(0)
  }
})

test('create a journey, open it, then archive it', async ({ page }) => {
  const name = `E2E journey ${Date.now()}`
  await page.goto('/journeys')
  await page.getByRole('button', { name: 'New journey' }).click()
  await page.getByRole('region', { name: 'New journey' }).getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create journey' }).click()
  await expect(page).toHaveURL(/\/journeys\/[^/]+$/)
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()

  await mainNav(page).getByRole('link', { name: 'Journeys' }).click()
  const link = page.getByRole('link', { name: new RegExp(`^${name}\\b`) })
  await link.click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()

  await page.goBack()
  await page.getByRole('button', { name: `Archive ${name}` }).click()
  await page.getByRole('group', { name: `Confirm archiving ${name}` }).getByRole('button', { name: 'Archive' }).click()
  await expect(link).toHaveCount(0)
})

test('hot lists render and a list opens with its progress', async ({ page }) => {
  await page.goto('/hot-lists?tab=hot-lists') // the default tab is My Lists, empty for a fresh account
  const first = page.getByRole('main').getByRole('listitem').getByRole('heading', { level: 2 }).getByRole('link').first()
  await expect(first).toBeVisible({ timeout: 15_000 })
  const listName = (await first.locator('span').first().textContent())!.trim() // the link also holds an aria-hidden arrow
  await first.click()
  await expect(page.getByRole('heading', { level: 1, name: listName })).toBeVisible()
  await expect(page.getByRole('progressbar', { name: `${listName} progress` })).toBeVisible()
  await expect(page.getByText(/^\d+ of \d+ visited$/).first()).toBeVisible()
})

test('settings shows storage and export sections', async ({ page }) => {
  await page.goto('/settings')
  await expect(page.getByRole('region', { name: 'Photo storage' })).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Photo storage used' }).or(page.getByText("Couldn't load storage use."))).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText("Couldn't load storage use.")).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Your data' })).toBeVisible()
})

test('public atlas link and custom /u/ link work signed out, and stop when turned off', async ({ page, browser }) => {
  const handle = `e2e-${Date.now().toString(36)}`
  const section = page.getByRole('region', { name: 'Public atlas link' })
  await page.goto('/settings')
  // Enabled = the link's status has loaded (while loading, a disabled "Create public link" shows even if a link is on).
  await expect(section.getByRole('button', { name: /Create public link|Turn off/ })).toBeEnabled({ timeout: 15_000 })
  if (await section.getByRole('button', { name: 'Turn off' }).isVisible()) {
    await section.getByRole('button', { name: 'Turn off' }).click() // left on by an earlier failed run
    await expect(section.getByRole('button', { name: 'Create public link' })).toBeEnabled()
  }

  await section.getByRole('button', { name: 'Create public link' }).click()
  const tokenUrl = await section.getByLabel('Public atlas link').inputValue()
  expect(tokenUrl).toMatch(/\/atlas\/[\w-]{16,}$/)
  await section.getByLabel('Custom link (optional)').fill(handle.toUpperCase()) // saved lowercased
  await section.getByRole('button', { name: 'Save' }).click()
  await expect(section.getByRole('link', { name: new RegExp(`/u/${handle}$`) })).toBeVisible()

  // A visitor with no session.
  const visitor = await browser.newContext({ baseURL: 'http://localhost:5173', storageState: { cookies: [], origins: [] } })
  const v = await visitor.newPage()
  await v.goto(`/u/${handle}`)
  await expect(v.getByRole('heading', { level: 1, name: `${handle}'s atlas` })).toBeVisible({ timeout: 15_000 })
  await v.goto(tokenUrl)
  await expect(v.getByRole('heading', { level: 1, name: 'A shared atlas' })).toBeVisible({ timeout: 15_000 })

  await section.getByRole('button', { name: 'Turn off' }).click()
  await expect(section.getByRole('button', { name: 'Create public link' })).toBeVisible()
  for (const url of [`/u/${handle}`, tokenUrl]) {
    await v.goto(url)
    await expect(v.getByText("This link isn't valid or was turned off.")).toBeVisible({ timeout: 15_000 })
  }
  await visitor.close()
})

/** Takes a place off the map if it's there (archived, so add_catalog_place starts fresh next time). */
async function removeFromMapIfPresent(page: import('@playwright/test').Page, name: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'List', exact: true }).click()
  const row = page.getByRole('button', { name: new RegExp(`^${name}\\b`) })
  await page.waitForTimeout(1500) // let the list load before deciding the place isn't there
  if (!(await row.count())) return
  await row.first().click()
  await page.getByRole('link', { name: 'Open details' }).click()
  await expect(page.getByRole('heading', { name: 'Your visits' })).toBeVisible() // page loaded, as in the pin-drop test
  await page.getByRole('button', { name: 'Remove from map' }).click()
  await page.getByRole('group', { name: 'Confirm removal' }).getByRole('button', { name: 'Remove' }).click()
  await expect(page).toHaveURL('/')
}

test('a Hot List visit made offline is kept on the device and syncs when back online', async ({ page, context }) => {
  test.setTimeout(90_000) // two map loads plus cleanup
  const site = 'Kalpeshwar Temple'
  await removeFromMapIfPresent(page, site) // a failed earlier run may have left it visited
  await page.goto('/hot-lists/panch-kedar')
  const row = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: site, exact: true }) })
  await expect(row.getByRole('button', { name: "I've been here" })).toBeVisible({ timeout: 15_000 })

  try {
    await context.setOffline(true)
    try {
      await row.getByRole('button', { name: "I've been here" }).click()
      await row.getByRole('button', { name: 'Mark visited' }).click()
      await expect(page.getByText("You're offline. Saved on this device; it'll sync when you're back online.")).toBeVisible()
      await expect(page.getByText('saved on this device, waiting to sync')).toBeVisible() // counted as visited before it's sent
    } finally {
      await context.setOffline(false)
    }
    await expect(page.getByText('Synced 1 visit saved offline.')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('saved on this device, waiting to sync')).toHaveCount(0)
    await expect(row.getByRole('button', { name: "I've been here" })).toHaveCount(0)
  } finally {
    await removeFromMapIfPresent(page, site)
  }
})

test('pasting coordinates, a Plus Code or a Google Maps link into search opens a pin there (nothing saved)', async ({ page }) => {
  await page.goto('/')
  const search = page.getByRole('combobox', { name: 'Search a place to add' })
  const panel = page.getByRole('complementary', { name: 'New pin' })

  // Plain coordinates, as Google Maps copies them. The reverse lookup (Photon) is a public service; skip if it's down.
  await search.fill('30.0869, 78.2676')
  await page.getByRole('button', { name: /^Use this location/ }).click()
  const lookupFailed = page.getByText(/Couldn't (identify a country|look up that spot)/)
  await expect(panel.or(lookupFailed)).toBeVisible({ timeout: 20_000 })
  if (await lookupFailed.isVisible()) test.skip(true, `Reverse lookup (Photon) failed: ${await lookupFailed.textContent()}`)
  await expect(panel.getByText('30.08690, 78.26760')).toBeVisible()
  await panel.getByRole('button', { name: 'Cancel adding' }).click()

  // A full Google Maps place link: the pin goes on the place itself (!3d/!4d), named from the link.
  await search.fill('https://www.google.com/maps/place/Kedarnath+Temple/@30.7346,79.0640,17z/data=!3m1!4b1!4m6!3m5!1s0x0!8m2!3d30.7352184!4d79.0668893')
  await page.getByRole('button', { name: /^Use “Kedarnath Temple”/ }).click()
  await expect(panel).toBeVisible({ timeout: 20_000 })
  await expect(panel.getByText('30.73522, 79.06689')).toBeVisible()
  await expect(panel.getByLabel('Name')).toHaveValue('Kedarnath Temple')
  await panel.getByRole('button', { name: 'Cancel adding' }).click()

  // A full Plus Code decodes on the spot.
  await search.fill('8J2XP3P8+3Q')
  await page.getByRole('button', { name: /^Use this location/ }).click()
  await expect(panel.getByText('30.73519, 79.06694')).toBeVisible({ timeout: 20_000 })
  await panel.getByRole('button', { name: 'Cancel adding' }).click()

  // A short Plus Code as Google Maps shows it: the town is looked up, then the nearest match is recovered.
  await search.fill('P3P8+3Q Kedarnath, Uttarakhand')
  await page.getByRole('button', { name: /^Use Plus Code P3P8\+3Q/ }).click()
  await expect(panel.getByText('30.73519, 79.06694')).toBeVisible({ timeout: 20_000 })
  await panel.getByRole('button', { name: 'Cancel adding' }).click()

  // Without its town a short code can't be placed, and says so.
  await search.fill('P3P8+3Q')
  await expect(page.getByText(/Add the town after the code/)).toBeVisible()

  // A link with no location explains what to paste instead, and nothing is sent to place search.
  await search.fill('https://www.google.com/maps/search/kedarnath+temple')
  await expect(page.getByText(/That Google Maps link has no location in it/)).toBeVisible()
})

test('upload a photo, see it in the gallery, then delete it', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/memories')
  await expect(page.getByRole('button', { name: 'Add photos' })).toBeVisible({ timeout: 15_000 })
  const photos = page.getByRole('button', { name: /^Photo/ })
  const before = await photos.count()
  // A real JPEG drawn in the browser, in a colour unique to this run, so it's never flagged as a duplicate.
  const jpeg = await page.evaluate(async (seed) => {
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 48
    const g = c.getContext('2d')!
    g.fillStyle = `hsl(${seed % 360} 70% 50%)`
    g.fillRect(0, 0, 64, 48)
    g.fillStyle = '#fff'
    g.fillText(String(seed), 4, 28)
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/jpeg', 0.9))
    return Array.from(new Uint8Array(await blob.arrayBuffer()))
  }, Date.now())
  await page.locator('input[type="file"]').setInputFiles({ name: 'e2e-photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpeg) })
  await expect(photos).toHaveCount(before + 1, { timeout: 30_000 })

  await photos.first().click()
  const viewer = page.getByRole('dialog', { name: 'Photo viewer' }).or(page.getByLabel('Photo viewer'))
  await expect(viewer.first()).toBeVisible()
  await page.getByRole('button', { name: 'Delete photo' }).click()
  await page.getByRole('group', { name: 'Confirm delete' }).getByRole('button', { name: 'Delete' }).click()
  await expect(photos).toHaveCount(before, { timeout: 15_000 })
})

test('write a memory, see it in the journal, then delete it', async ({ page }) => {
  const title = `E2E memory ${Date.now()}`
  await page.goto('/memories')
  await page.getByRole('button', { name: 'New memory' }).click()
  const form = page.getByRole('form', { name: 'New memory' })
  await form.getByLabel('Title').fill(title)
  await form.getByLabel('What do you want to remember?').fill('Sunrise over the Mandakini valley.')
  await form.getByRole('button', { name: 'Save memory' }).click()
  const heading = page.getByRole('heading', { level: 3, name: title })
  await expect(heading).toBeVisible()
  await expect(page.getByText('Sunrise over the Mandakini valley.')).toBeVisible()

  const item = page.locator('li, article').filter({ has: heading }).last()
  await item.getByRole('button', { name: 'Delete', exact: true }).click()
  await item.getByRole('group', { name: 'Confirm delete' }).getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(heading).toHaveCount(0)
})

test('following a Hot List puts its sites in the Seal Book as empty slots', async ({ page }) => {
  await page.goto('/hot-lists?tab=hot-lists')
  const follow = page.getByRole('button', { name: 'Follow Panch Kedar' })
  await expect(follow).toBeVisible({ timeout: 15_000 })
  if ((await follow.getAttribute('aria-pressed')) === 'true') await follow.click() // left followed by an earlier failed run
  await expect(follow).toHaveAttribute('aria-pressed', 'false')
  await follow.click()
  await expect(follow).toHaveAttribute('aria-pressed', 'true')
  try {
    await page.goto('/seal-book')
    const section = page.getByRole('region', { name: /Panch Kedar/ })
    await expect(section).toBeVisible({ timeout: 15_000 })
    await expect(section.getByText('Not visited yet')).toHaveCount(5) // one empty slot per site
    await expect(page.getByText(/\d+ of \d+ earned\./)).toBeVisible()
  } finally {
    await page.goto('/hot-lists?tab=hot-lists')
    await page.getByRole('button', { name: 'Follow Panch Kedar' }).click()
    await expect(page.getByRole('button', { name: 'Follow Panch Kedar' })).toHaveAttribute('aria-pressed', 'false')
  }
})
