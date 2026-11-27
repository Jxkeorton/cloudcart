import { execFileSync } from 'node:child_process'
import { expect, test, type Page } from '@playwright/test'

// These create accounts and products, so they only run against a local build and database.
test.skip(!!process.env.BASE_URL, 'changes data: local runs only')

const unique = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`
const run = (command: string, args: string[]) => execFileSync(command, args, { stdio: 'pipe' })

test.beforeEach(async ({ context }) => {
  const part = () => 1 + Math.floor(Math.random() * 250)
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': `10.${part()}.${part()}.${part()}` })
})

async function register(page: Page, email: string) {
  await page.goto('/signup')
  await page.getByLabel('Name').fill('Test Person')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('a-long-test-password')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL('/account')
}

test('a visitor is asked to sign in before saving to a wishlist', async ({ page }) => {
  await page.goto('/product/beanie-hat')
  await page.getByRole('button', { name: 'Save Beanie Hat to wishlist' }).click()

  await expect(page.getByText('Sign in to save items to your wishlist.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL('/signin?next=%2Fproduct%2Fbeanie-hat')
})

test('wishlist: save from a card, keep after reload, remove', async ({ page }) => {
  await register(page, `wish-${unique()}@example.com`)

  await page.goto('/category/clothing')
  const heart = page.getByRole('button', { name: 'Save Beanie Hat to wishlist' })
  await heart.click()
  await expect(page.getByText('Beanie Hat saved to your wishlist')).toBeVisible()

  await page.goto('/wishlist')
  await expect(page.getByRole('heading', { level: 2, name: 'Beanie Hat' })).toBeVisible()
  await expect(page.locator('article')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('article')).toHaveCount(1)

  await page.goto('/product/beanie-hat')
  const saved = page.getByRole('button', { name: 'Remove Beanie Hat from wishlist' }).first()
  await expect(saved).toHaveAttribute('aria-pressed', 'true')

  await page.goto('/wishlist')
  await page.getByRole('button', { name: 'Remove Beanie Hat from wishlist' }).click()
  await expect(page.getByText('Nothing saved yet.')).toBeVisible()
})

test('admin: add a product with an image, change stock, move an order on', async ({ page }) => {
  test.slow()
  const id = unique()
  const email = `admin-${id}@example.com`
  const name = `Zz Test Lantern ${id}`
  await register(page, email)
  run('npm', ['run', 'user', '--', 'make-admin', email])

  try {
    // Add a product, first with a file that is not really an image.
    await page.goto('/admin/products')
    await page.getByRole('link', { name: 'Add product' }).click()
    await page.getByLabel('Name').fill(name)
    await page.getByLabel('Description').fill(email)
    await page.getByLabel('Price in pounds').fill('14.50')
    await page.getByLabel('Category').selectOption('homeware')
    await page.getByLabel('Stock').fill('9')
    const upload = page.getByLabel('Image (optional)')
    const hasStorage = (await upload.count()) > 0

    if (hasStorage) {
      await upload.setInputFiles({ name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('<svg/>') })
      await page.getByRole('button', { name: 'Add product' }).click()
      await expect(page.getByRole('alert').filter({ hasText: 'JPEG, PNG or WebP' })).toBeVisible()
      // The form is cleared after an error, so fill it in again with a real picture.
      await page.getByLabel('Name').fill(name)
      await page.getByLabel('Description').fill(email)
      await page.getByLabel('Price in pounds').fill('14.50')
      await page.getByLabel('Category').selectOption('homeware')
      await page.getByLabel('Stock').fill('9')
      await upload.setInputFiles('tests/e2e/test-image.png')
    }
    await page.getByRole('button', { name: 'Add product' }).click()
    await expect(page).toHaveURL('/admin/products')

    // It is on the storefront, with its picture.
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(page.getByText('£14.50').first()).toBeVisible()
    await expect(page.getByText('9 in stock')).toBeVisible()
    const picture = page.getByRole('img', { name })
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    if (hasStorage) expect(await picture.getAttribute('src')).toContain('product-images')
    const productUrl = page.url()

    // Change stock in the table; the storefront shows it on the next load.
    for (const [stock, shown] of [['2', 'Only 2 left'], ['0', 'Sold out']]) {
      await page.goto('/admin/products')
      await page.getByLabel(`Stock of ${name}`, { exact: true }).fill(stock)
      await page.getByRole('button', { name: `Save stock of ${name}` }).click()
      await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible()
      await expect(page.getByLabel(`Stock of ${name}`, { exact: true })).toHaveValue(stock)
      await page.goto(productUrl)
      // "first": a related product further down the page may also say "Sold out".
      await expect(page.getByText(shown, { exact: true }).first()).toBeVisible()
      await expect(page.getByRole('button', { name: 'Add to bag', exact: true })).toHaveCount(stock === '0' ? 0 : 1)
    }

    // Edit the price.
    await page.goto('/admin/products')
    await page.getByRole('link', { name: `Edit ${name}` }).click()
    await page.getByLabel('Price in pounds').fill('16.00')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page).toHaveURL('/admin/products')
    await page.goto(productUrl)
    await expect(page.getByText('£16', { exact: true }).first()).toBeVisible()

    // Move an order along and see it in the customer's tracking.
    run('npx', ['tsx', 'tests/e2e/database.ts', 'seed-order', email])
    await page.goto('/account/orders')
    await page.getByRole('link', { name: /^Order / }).click()
    await expect(page).toHaveURL(/\/account\/orders\/.+/)
    const heading = page.getByRole('heading', { level: 1, name: /^Order [A-Z0-9]{8}$/i })
    await expect(heading).toBeVisible()
    const tracking = page.url()
    const reference = (await heading.innerText()).split(' ').pop()!
    await page.goto('/admin/orders')
    await page.getByRole('button', { name: `Mark packed: order ${reference.toUpperCase()}` }).click()
    await expect(page.getByRole('button', { name: `Mark shipped: order ${reference.toUpperCase()}` })).toBeVisible()
    await page.goto(tracking)
    await expect(page.locator('li[aria-current="step"]')).toContainText('Packed')
  } finally {
    run('npx', ['tsx', 'tests/e2e/database.ts', 'clean-up', email])
  }
})
