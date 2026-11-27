// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const retrieve = vi.fn()
const listLineItems = vi.fn()
vi.mock('@/lib/stripe', () => ({ getStripe: () => ({ checkout: { sessions: { retrieve, listLineItems } } }) }))

const { getPaidOrder } = await import('@/lib/stripe-order')

const session = (over: Record<string, unknown> = {}) => ({
  id: 'cs_test_1',
  metadata: { app: 'cloudcart' },
  payment_status: 'paid',
  amount_total: 5598,
  customer_details: { email: 'buyer@example.com' },
  collected_information: {
    shipping_details: {
      name: 'A Buyer',
      address: { line1: '1 Road', line2: null, city: 'Cardiff', postal_code: 'CF1 1AA', country: 'GB' },
    },
  },
  payment_intent: { id: 'pi_1', payment_method: { type: 'card', card: {} } },
  ...over,
})

const line = (over: Record<string, unknown> = {}) => ({
  description: 'Desk Lamp',
  quantity: 2,
  price: { unit_amount: 2799, product: { metadata: { productId: 'p04' } } },
  ...over,
})

beforeEach(() => {
  retrieve.mockResolvedValue(session())
  listLineItems.mockResolvedValue({ data: [line()] })
})
afterEach(() => vi.clearAllMocks())

describe('getPaidOrder', () => {
  it('builds the order from what Stripe says was paid', async () => {
    expect(await getPaidOrder('cs_test_1')).toEqual({
      stripeSessionId: 'cs_test_1',
      userId: null,
      totalPence: 5598,
      email: 'buyer@example.com',
      shipping: { name: 'A Buyer', line1: '1 Road', line2: null, city: 'Cardiff', postcode: 'CF1 1AA', country: 'GB' },
      payment: { method: 'card', stripePaymentIntent: 'pi_1' },
      items: [{ productId: 'p04', name: 'Desk Lamp', unitPricePence: 2799, quantity: 2 }],
    })
  })

  it('keeps the account that started the checkout', async () => {
    retrieve.mockResolvedValue(session({ metadata: { app: 'cloudcart', userId: 'user1' } }))

    expect((await getPaidOrder('cs_test_1'))?.userId).toBe('user1')
  })

  it.each([
    ['Link', { type: 'link' }, 'link'],
    ['Apple Pay', { type: 'card', card: { wallet: { type: 'apple_pay' } } }, 'apple_pay'],
  ])('records %s as the payment method', async (_label, paymentMethod, expected) => {
    retrieve.mockResolvedValue(session({ payment_intent: { id: 'pi_1', payment_method: paymentMethod } }))

    expect((await getPaidOrder('cs_test_1'))?.payment.method).toBe(expected)
  })

  it.each([
    ['not paid', { payment_status: 'unpaid' }],
    ['made by another app', { metadata: {} }],
  ])('ignores a session that is %s', async (_label, over) => {
    retrieve.mockResolvedValue(session(over))

    expect(await getPaidOrder('cs_test_1')).toBeNull()
    expect(listLineItems).not.toHaveBeenCalled()
  })

  it('fails loudly if a line cannot be matched to a product', async () => {
    listLineItems.mockResolvedValue({ data: [line({ price: { unit_amount: 1, product: { metadata: {} } } })] })

    await expect(getPaidOrder('cs_test_1')).rejects.toThrow('missing its product')
  })
})
