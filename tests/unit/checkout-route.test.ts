// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getProductsForCheckout = vi.fn()
const createSession = vi.fn()
const getCurrentUser = vi.fn()
const allowAttempt = vi.fn()

vi.mock('@/lib/db', () => ({ getProductsForCheckout }))
vi.mock('@/lib/auth/session', () => ({ getCurrentUser }))
vi.mock('@/lib/db/rate-limit', () => ({ allowAttempt }))
vi.mock('@/lib/stripe', () => ({ getStripe: () => ({ checkout: { sessions: { create: createSession } } }) }))

const { POST } = await import('@/app/api/checkout/route')

const storedProduct = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  name: 'Desk Lamp',
  price: 40,
  stock: 100,
  imageUrl: 'https://cdn.example/product.jpg',
  ...over,
})

const post = (body: unknown, url = 'https://www.example.com/api/checkout') =>
  POST(
    new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  )

beforeEach(() => {
  allowAttempt.mockResolvedValue(true)
  getProductsForCheckout.mockResolvedValue([storedProduct()])
  createSession.mockResolvedValue({ url: 'https://checkout.stripe.com/pay/cs_test_123' })
  vi.stubEnv('STRIPE_SHIPPING_RATE_ID', '')
  vi.stubEnv('SITE_URL', '')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllEnvs()
})

describe('POST /api/checkout: validation', () => {
  it.each([
    ['malformed JSON', 'not json'],
    ['an empty cart', { items: [] }],
    ['a missing items array', {}],
    ['a quantity of zero', { items: [{ id: 'p1', quantity: 0 }] }],
    ['a fractional quantity', { items: [{ id: 'p1', quantity: 1.5 }] }],
    ['a quantity over the limit', { items: [{ id: 'p1', quantity: 21 }] }],
    ['an empty product id', { items: [{ id: '', quantity: 1 }] }],
  ])('rejects %s with a 400', async (_label, body) => {
    const res = await post(body)
    expect(res.status).toBe(400)
    expect(createSession).not.toHaveBeenCalled()
  })
})

describe('POST /api/checkout: products', () => {
  it('rejects a product that no longer exists', async () => {
    getProductsForCheckout.mockResolvedValue([])
    const res = await post({ items: [{ id: 'gone', quantity: 1 }] })

    expect(res.status).toBe(409)
    expect(createSession).not.toHaveBeenCalled()
  })

  it('rejects a sold-out product and names it', async () => {
    getProductsForCheckout.mockResolvedValue([storedProduct({ stock: 0 })])
    const res = await post({ items: [{ id: 'p1', quantity: 1 }] })

    expect(res.status).toBe(409)
    expect((await res.json()).error).toContain('Desk Lamp')
    expect(createSession).not.toHaveBeenCalled()
  })
})

describe('POST /api/checkout: stock', () => {
  it('rejects more units than are in stock and says how many are left', async () => {
    getProductsForCheckout.mockResolvedValue([storedProduct({ stock: 2 })])
    const res = await post({ items: [{ id: 'p1', quantity: 3 }] })

    expect(res.status).toBe(409)
    expect((await res.json()).error).toContain('Only 2 of Desk Lamp left')
    expect(createSession).not.toHaveBeenCalled()
  })

  it('checks stock against the combined quantity of duplicate lines', async () => {
    getProductsForCheckout.mockResolvedValue([storedProduct({ stock: 3 })])
    const res = await post({ items: [{ id: 'p1', quantity: 2 }, { id: 'p1', quantity: 2 }] })

    expect(res.status).toBe(409)
  })

  it('allows buying exactly the last units', async () => {
    getProductsForCheckout.mockResolvedValue([storedProduct({ stock: 2 })])
    const res = await post({ items: [{ id: 'p1', quantity: 2 }] })

    expect(res.status).toBe(200)
  })

  it("stops the quantity on Stripe's page going above the stock", async () => {
    getProductsForCheckout.mockResolvedValue([storedProduct({ stock: 4 })])
    await post({ items: [{ id: 'p1', quantity: 1 }] })

    expect(createSession.mock.calls[0][0].line_items[0].adjustable_quantity).toEqual({
      enabled: true,
      minimum: 1,
      maximum: 4,
    })
  })

  it('returns a 500 with a safe message when the database cannot be reached', async () => {
    getProductsForCheckout.mockRejectedValue(new Error('Login failed for user secret_admin'))
    const res = await post({ items: [{ id: 'p1', quantity: 1 }] })

    expect(res.status).toBe(500)
    expect((await res.json()).error).not.toContain('secret_admin')
  })
})

describe('POST /api/checkout: Stripe session', () => {
  it('uses the stored price and ignores any price the browser sends', async () => {
    const res = await post({ items: [{ id: 'p1', quantity: 2, price: 0.01, name: 'Free lamp' }] })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ url: 'https://checkout.stripe.com/pay/cs_test_123' })

    const [params] = createSession.mock.calls[0]
    expect(params.line_items).toHaveLength(1)
    expect(params.line_items[0].quantity).toBe(2)
    expect(params.line_items[0].price_data.unit_amount).toBe(4000)
    expect(params.line_items[0].price_data.product_data.name).toBe('Desk Lamp')
    expect(params.line_items[0].price_data.currency).toBe('gbp')
  })

  it('converts fractional pound prices to whole pence without float drift', async () => {
    getProductsForCheckout.mockResolvedValue([storedProduct({ price: 19.99 })])
    await post({ items: [{ id: 'p1', quantity: 1 }] })

    expect(createSession.mock.calls[0][0].line_items[0].price_data.unit_amount).toBe(1999)
  })

  it('merges duplicate product ids into a single line', async () => {
    await post({ items: [{ id: 'p1', quantity: 2 }, { id: 'p1', quantity: 3 }] })

    expect(getProductsForCheckout).toHaveBeenCalledWith(['p1'])
    const lines = createSession.mock.calls[0][0].line_items
    expect(lines).toHaveLength(1)
    expect(lines[0].quantity).toBe(5)
  })

  it('caps merged quantities at the maximum', async () => {
    await post({ items: [{ id: 'p1', quantity: 20 }, { id: 'p1', quantity: 20 }] })

    expect(createSession.mock.calls[0][0].line_items[0].quantity).toBe(20)
  })

  it('builds return URLs from the request origin and asks Stripe for the session id', async () => {
    await post({ items: [{ id: 'p1', quantity: 1 }] }, 'https://shop.example/api/checkout')

    const [params] = createSession.mock.calls[0]
    expect(params.success_url).toBe(
      'https://shop.example/success?session_id={CHECKOUT_SESSION_ID}',
    )
    expect(params.cancel_url).toBe('https://shop.example/')
  })

  it('keeps checkout UK-only, offering card and Link', async () => {
    await post({ items: [{ id: 'p1', quantity: 1 }] })

    const [params] = createSession.mock.calls[0]
    expect(params.mode).toBe('payment')
    expect(params.allowed_payment_method_types).toEqual(['card', 'link'])
    expect(params.shipping_address_collection.allowed_countries).toEqual(['GB'])
    expect(params.automatic_tax).toEqual({ enabled: false })
  })

  it('turns on automatic tax only when configured', async () => {
    vi.stubEnv('STRIPE_AUTOMATIC_TAX', 'true')
    await post({ items: [{ id: 'p1', quantity: 1 }] })

    expect(createSession.mock.calls[0][0].automatic_tax).toEqual({ enabled: true })
  })

  it('tags the session and each line so the webhook can save the order', async () => {
    await post({ items: [{ id: 'p1', quantity: 1 }] })

    const [params] = createSession.mock.calls[0]
    expect(params.metadata).toEqual({ app: 'cloudcart' })
    expect(params.line_items[0].price_data.product_data.metadata).toEqual({ productId: 'p1' })
  })

  it("links a signed-in customer's checkout to their account", async () => {
    getCurrentUser.mockResolvedValue({ id: 'user1', email: 'buyer@example.com' })
    await post({ items: [{ id: 'p1', quantity: 1 }], userId: 'someone-else' })

    const [params] = createSession.mock.calls[0]
    expect(params.metadata).toEqual({ app: 'cloudcart', userId: 'user1' })
    expect(params.customer_email).toBe('buyer@example.com')
  })

  it('prefers SITE_URL for the return URLs, for use behind the Azure front end', async () => {
    vi.stubEnv('SITE_URL', 'https://cloudcart.example')
    await post({ items: [{ id: 'p1', quantity: 1 }] }, 'http://localhost:8080/api/checkout')

    const [params] = createSession.mock.calls[0]
    expect(params.success_url).toBe('https://cloudcart.example/success?session_id={CHECKOUT_SESSION_ID}')
    expect(params.cancel_url).toBe('https://cloudcart.example/')
  })

  it('adds a shipping option only when a rate is configured', async () => {
    await post({ items: [{ id: 'p1', quantity: 1 }] })
    expect(createSession.mock.calls[0][0]).not.toHaveProperty('shipping_options')

    vi.stubEnv('STRIPE_SHIPPING_RATE_ID', 'shr_custom')
    await post({ items: [{ id: 'p1', quantity: 1 }] })
    expect(createSession.mock.calls[1][0].shipping_options).toEqual([{ shipping_rate: 'shr_custom' }])
  })

  it('sends Stripe only absolute https image URLs', async () => {
    await post({ items: [{ id: 'p1', quantity: 1 }] })
    expect(createSession.mock.calls[0][0].line_items[0].price_data.product_data.images).toEqual([
      'https://cdn.example/product.jpg',
    ])

    getProductsForCheckout.mockResolvedValue([storedProduct({ imageUrl: '/images/local.svg' })])
    await post({ items: [{ id: 'p1', quantity: 1 }] })
    expect(createSession.mock.calls[1][0].line_items[0].price_data.product_data.images).toEqual([])
  })

  it('returns a 500 with a safe message when Stripe fails', async () => {
    createSession.mockRejectedValue(new Error('sk_live_secret exploded'))
    const res = await post({ items: [{ id: 'p1', quantity: 1 }] })

    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.error).not.toContain('sk_live')
  })

  it('limits how many checkouts one visitor can start', async () => {
    allowAttempt.mockResolvedValue(false)
    const res = await post({ items: [{ id: 'p1', quantity: 1 }] })

    expect(res.status).toBe(429)
    expect(createSession).not.toHaveBeenCalled()
  })

  it('rejects product ids that are far too long', async () => {
    expect((await post({ items: [{ id: 'x'.repeat(31), quantity: 1 }] })).status).toBe(400)
  })
})
