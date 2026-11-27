import { expect, test, type Page } from '@playwright/test'
import { generate } from 'otplib'

// These register real accounts, so they only run against a local build and database.
test.skip(!!process.env.BASE_URL, 'creates accounts: local runs only')

const password = 'a-long-test-password'
const newEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`

// A different visitor address for each test, so rate limits from one do not affect another.
test.beforeEach(async ({ context }) => {
  const part = () => 1 + Math.floor(Math.random() * 250)
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': `10.${part()}.${part()}.${part()}` })
})

async function register(page: Page, email: string, next = '') {
  await page.goto(`/signup${next}`)
  await page.getByLabel('Name').fill('Test Buyer')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
}

async function signIn(page: Page, email: string, secret = password) {
  await page.goto('/signin')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(secret)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}

async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
}

/** The code an authenticator app would show, `stepsAhead` 30 second steps from now. */
const codeFor = (secret: string, stepsAhead = 0) =>
  generate({ secret, epoch: Math.floor(Date.now() / 1000) + stepsAhead * 30 })

test('register, see account pages, sign out and sign back in', async ({ page, context }) => {
  const email = newEmail()
  await register(page, email)
  await expect(page).toHaveURL('/account')

  const cookie = (await context.cookies()).find((c) => c.name.includes('session-token'))
  expect(cookie?.httpOnly).toBe(true)

  await page.getByRole('link', { name: 'Your orders' }).first().click()
  await expect(page.getByText('No orders yet.')).toBeVisible()

  await signOut(page)
  await page.goto('/account')
  await expect(page).toHaveURL('/signin?next=%2Faccount')

  await signIn(page, email)
  await expect(page).toHaveURL('/account')
})

test('a wrong password and a repeated email are refused', async ({ page }) => {
  const email = newEmail()
  await register(page, email)
  await expect(page).toHaveURL('/account')
  await signOut(page)

  await signIn(page, email, 'not-the-password')
  await expect(page.getByRole('alert').filter({ hasText: 'Wrong email or password.' })).toBeVisible()

  await register(page, email)
  await expect(page.getByRole('alert').filter({ hasText: 'already exists' })).toBeVisible()
})

test('sign-in cannot be used to send someone to another site', async ({ page }) => {
  await register(page, newEmail(), '?next=https://example.org/steal')
  await expect(page).toHaveURL('/account')
})

test('a customer cannot open admin pages', async ({ page }) => {
  await register(page, newEmail())
  await expect(page).toHaveURL('/account')

  const response = await page.goto('/admin/payments')
  expect(response?.status()).toBe(404)
})

test('two-step sign-in: set up, then required at the next sign-in', async ({ page }) => {
  const email = newEmail()
  await register(page, email)
  await expect(page).toHaveURL('/account')

  await page.goto('/account/security')
  await page.getByRole('button', { name: 'Set up two-step sign-in' }).click()
  const secret = (await page.getByTestId('mfa-secret').innerText()).trim()
  await expect(page.getByRole('img', { name: /QR code/ })).toBeVisible()
  await page.getByLabel('Six digit code').fill(await codeFor(secret))
  await page.getByRole('button', { name: 'Turn on two-step sign-in' }).click()
  await expect(page.getByText('Two-step sign-in is on.')).toBeVisible()

  await signOut(page)
  await signIn(page, email)
  await expect(page).toHaveURL(/\/signin\/verify/)

  // The password alone gives access to nothing.
  await page.goto('/account/orders')
  await expect(page).toHaveURL(/\/signin\/verify/)

  // A forged session update claiming to be verified changes nothing.
  await page.evaluate(async () => {
    const { csrfToken } = await (await fetch('/api/auth/csrf')).json()
    await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ csrfToken, data: { mfaVerified: true } }),
    })
  })
  await page.goto('/account')
  await expect(page).toHaveURL(/\/signin\/verify/)

  await page.getByLabel('Six digit code').fill('000000')
  await page.getByRole('button', { name: 'Verify' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'did not work' })).toBeVisible()

  // The next code, because the one used during set-up cannot be used again.
  await page.getByLabel('Six digit code').fill(await codeFor(secret, 1))
  await page.getByRole('button', { name: 'Verify' }).click()
  await expect(page).toHaveURL('/account')
})

test('security headers are sent and pages run without breaking the content policy', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) problems.push(message.text())
  })

  const response = await page.goto('/')
  const headers = response!.headers()
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(headers['strict-transport-security']).toContain('max-age=')
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['x-frame-options']).toBe('DENY')
  expect(headers['x-powered-by']).toBeUndefined()

  await page.locator('#products article h3').first().click()
  await page.getByRole('button', { name: 'Add to bag' }).click()
  await register(page, newEmail())
  await page.getByRole('button', { name: 'Account menu' }).click()
  await expect(page.getByRole('menuitem', { name: 'Security' })).toBeVisible()
  expect(problems).toEqual([])
})
