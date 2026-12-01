import { expect, test } from '@playwright/test'

test.describe('storefront', () => {
  test('home page shows the hero, the trust strip and products', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/CloudCart/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'All products' })).toBeVisible()
    expect(await page.locator('#products article').count()).toBeGreaterThan(0)
    await expect(page.getByText('UK delivery addresses')).toBeVisible()
  })

  test('product prices are formatted as pounds', async ({ page }) => {
    await page.goto('/')
    const price = page.locator('#products article').first().getByText(/^£\d/)
    await expect(price).toBeVisible()
  })

  test('has no horizontal scroll', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('category filter chips narrow the grid', async ({ page }) => {
    await page.goto('/')
    const chips = page.getByRole('group', { name: 'Filter by category' }).getByRole('button')
    test.skip((await chips.count()) < 2, 'needs at least two product categories')

    const all = await page.locator('#products article').count()
    await chips.nth(1).click()
    await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'true')

    const filtered = await page.locator('#products article').count()
    expect(filtered).toBeGreaterThan(0)
    expect(filtered).toBeLessThan(all)

    await chips.first().click()
    await expect(page.locator('#products article')).toHaveCount(all)
  })

  test('category pages and info pages load', async ({ page }) => {
    for (const [path, heading] of [
      ['/category/hiking', 'Hiking'],
      ['/category/camping', 'Camping'],
      ['/about', 'What is CloudCart?'],
      ['/contact', 'Contact us'],
    ] as const) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    }
  })

  test('an unknown product shows the not-found page', async ({ page }) => {
    const response = await page.goto('/product/this-product-does-not-exist')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()

    expect((await page.goto('/category/not-a-category'))?.status()).toBe(404)
  })

  test('the success page redirects home without a session id', async ({ page }) => {
    await page.goto('/success')
    await expect(page).toHaveURL('/')
  })

  test('the success page redirects home for a session id Stripe does not know', async ({ page }) => {
    test.skip(
      !process.env.STRIPE_SECRET_KEY && !process.env.BASE_URL,
      'needs a Stripe key: set STRIPE_SECRET_KEY locally, or run against a deployed site with BASE_URL',
    )
    await page.goto('/success?session_id=cs_test_not_real')
    await expect(page).toHaveURL('/')
  })

  test('the success page never crashes when Stripe cannot be reached', async ({ page }) => {
    test.skip(
      !!process.env.STRIPE_SECRET_KEY || !!process.env.BASE_URL,
      'only meaningful for a local build without a Stripe key',
    )
    await page.goto('/success?session_id=cs_test_anything')
    await expect(page.getByRole('heading', { name: /couldn.t confirm your order/i })).toBeVisible()
  })

  test('a sold-out product cannot be added to the bag', async ({ page }) => {
    await page.goto('/product/sleeping-bag')
    await expect(page.getByText('Sold out', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add to bag' })).toHaveCount(0)
  })

  test('a product page shows how much stock there is', async ({ page }) => {
    await page.goto('/product/beanie-hat')
    await expect(page.getByText(/^(Only \d+ left|\d+ in stock)$/)).toBeVisible()
  })

  test('the health check responds', async ({ request }) => {
    const res = await request.get('/api/health')
    expect(await res.json()).toEqual({ ok: true })
  })

  test('sitemap and robots are served', async ({ request }) => {
    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.ok()).toBe(true)
    expect(await sitemap.text()).toContain('/product/')

    const robots = await request.get('/robots.txt')
    expect(await robots.text()).toContain('Disallow: /api/')
  })
})

test.describe('orders and payments', () => {
  for (const path of ['/account', '/account/orders', '/account/orders/some-id', '/account/security', '/admin/payments', '/admin/products', '/admin/products/new', '/admin/orders', '/wishlist']) {
    test(`${path} asks a visitor to sign in`, async ({ page }) => {
      await page.goto(path)
      await expect(page).toHaveURL(`/signin?next=${encodeURIComponent(path)}`)
      await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
    })
  }

  test('the wishlist API refuses a visitor who is not signed in', async ({ request }) => {
    const res = await request.post('/api/wishlist', { data: { productId: 'p01' } })
    expect(res.status()).toBe(401)
  })

  test('the Stripe webhook refuses an unsigned request', async ({ request }) => {
    const res = await request.post('/api/stripe/webhook', { data: { type: 'checkout.session.completed' } })
    // 400 for a bad signature; 500 if the server has no signing secret configured.
    expect([400, 500]).toContain(res.status())
  })
})

test.describe('navigation', () => {
  test('desktop nav marks the current page', async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'desktop navigation')
    await page.goto('/')
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About' }).click()
    await expect(page).toHaveURL('/about')
    await expect(
      page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'About' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('the home link is marked as current on a fresh load of the home page', async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'desktop navigation')
    await page.goto('/')
    await expect(
      page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home', exact: true }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('mobile menu opens, navigates and closes', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile navigation')
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()

    const menu = page.getByRole('dialog')
    await expect(menu).toBeVisible()
    await menu.getByRole('link', { name: 'Contact' }).click()

    await expect(page).toHaveURL('/contact')
    await expect(menu).toBeHidden()
  })
})

test.describe('privacy', () => {
  test('the privacy notice is linked from the footer and states the cookie position', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click()

    await expect(page.getByRole('heading', { level: 1, name: 'Privacy notice' })).toBeVisible()
    await expect(page.getByText('essential cookies').first()).toBeVisible()
    for (const processor of ['Microsoft Azure', 'Stripe', 'Google']) {
      await expect(page.getByText(processor).first()).toBeVisible()
    }
  })

  test('downloading or deleting an account needs signing in', async ({ page, request }) => {
    expect((await request.get('/api/account/export')).status()).toBe(401)
    await page.goto('/account/delete')
    await expect(page).toHaveURL(/\/signin/)
  })
})
