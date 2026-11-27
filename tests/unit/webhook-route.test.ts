// @vitest-environment node
// Uses Stripe's real signature code, so forged and altered requests are tested properly.
// Only the calls to Stripe's servers and to the database are replaced.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Stripe from 'stripe'

const stripe = new Stripe('sk_test_unit')
const getPaidOrder = vi.fn()
const recordPaidOrder = vi.fn()

vi.mock('@/lib/stripe', () => ({ getStripe: () => stripe }))
vi.mock('@/lib/stripe-order', () => ({ getPaidOrder }))
vi.mock('@/lib/db/orders', () => ({ recordPaidOrder }))

const { POST } = await import('@/app/api/stripe/webhook/route')

const SECRET = 'whsec_unit_test'
const event = (type: string) =>
  JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object: { id: 'cs_test_1' } } })

const send = (body: string, signature?: string) =>
  POST(
    new Request('https://shop.example/api/stripe/webhook', {
      method: 'POST',
      headers: {
        'stripe-signature': signature ?? stripe.webhooks.generateTestHeaderString({ payload: body, secret: SECRET }),
      },
      body,
    }),
  )

beforeEach(() => {
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', SECRET)
  getPaidOrder.mockResolvedValue({ stripeSessionId: 'cs_test_1' })
  recordPaidOrder.mockResolvedValue('created')
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllEnvs()
})

describe('POST /api/stripe/webhook: security', () => {
  it('rejects a request with no signature', async () => {
    const res = await send(event('checkout.session.completed'), '')
    expect(res.status).toBe(400)
    expect(recordPaidOrder).not.toHaveBeenCalled()
  })

  it('rejects a signature made with a different secret', async () => {
    const body = event('checkout.session.completed')
    const forged = stripe.webhooks.generateTestHeaderString({ payload: body, secret: 'whsec_wrong' })

    expect((await send(body, forged)).status).toBe(400)
    expect(recordPaidOrder).not.toHaveBeenCalled()
  })

  it('rejects a body changed after it was signed', async () => {
    const body = event('checkout.session.completed')
    const signature = stripe.webhooks.generateTestHeaderString({ payload: body, secret: SECRET })

    expect((await send(body.replace('cs_test_1', 'cs_test_2'), signature)).status).toBe(400)
    expect(getPaidOrder).not.toHaveBeenCalled()
  })

  it('refuses to run without a signing secret', async () => {
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', '')
    expect((await send(event('checkout.session.completed'), 'x')).status).toBe(500)
    expect(recordPaidOrder).not.toHaveBeenCalled()
  })
})

describe('POST /api/stripe/webhook: events', () => {
  it.each(['checkout.session.completed', 'checkout.session.async_payment_succeeded'])(
    'saves the order for %s',
    async (type) => {
      const res = await send(event(type))

      expect(res.status).toBe(200)
      expect(getPaidOrder).toHaveBeenCalledWith('cs_test_1')
      expect(recordPaidOrder).toHaveBeenCalledWith({ stripeSessionId: 'cs_test_1' })
    },
  )

  it('saves nothing for a session that is unpaid or not ours', async () => {
    getPaidOrder.mockResolvedValue(null)

    expect((await send(event('checkout.session.completed'))).status).toBe(200)
    expect(recordPaidOrder).not.toHaveBeenCalled()
  })

  it.each(['checkout.session.expired', 'payment_intent.created'])('accepts %s without saving', async (type) => {
    expect((await send(event(type))).status).toBe(200)
    expect(recordPaidOrder).not.toHaveBeenCalled()
  })

  it('replies 500 so Stripe retries when saving fails', async () => {
    recordPaidOrder.mockRejectedValue(new Error('database asleep'))

    expect((await send(event('checkout.session.completed'))).status).toBe(500)
  })
})
