/**
 * Proves the order rules against a real SQL Server: one order per payment, and stock that is
 * never oversold even when requests arrive at the same moment.
 */
import { requireLocalDatabase } from './local-database'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { getDb } from '@/lib/db/client'
import {
  getOrderBySession,
  getOrderForUser,
  getOrdersForUser,
  recordPaidOrder,
  setOrderStatus,
  type PaidOrder,
} from '@/lib/db/orders'

requireLocalDatabase()

const A = 'itest-product-a'
const B = 'itest-product-b'
const db = getDb()

const paid = (session: string, items: [string, number][], userId: string | null = null): PaidOrder => ({
  stripeSessionId: `cs_test_itest${session}`,
  userId,
  totalPence: 1000,
  email: 'buyer@example.com',
  shipping: { name: null, line1: null, line2: null, city: null, postcode: null, country: null },
  payment: { method: 'card', stripePaymentIntent: null },
  items: items.map(([productId, quantity]) => ({ productId, name: productId, unitPricePence: 500, quantity })),
})

const stock = async (productId: string) =>
  (await db.inventory.findUniqueOrThrow({ where: { productId } })).stock

const setStock = (productId: string, value: number) =>
  db.inventory.update({ where: { productId }, data: { stock: value } })

const testOrders = { stripeSessionId: { startsWith: 'cs_test_itest' } }

async function cleanUp() {
  await db.order.deleteMany({ where: testOrders })
  await db.product.deleteMany({ where: { id: { in: [A, B] } } })
  await db.category.deleteMany({ where: { id: 'itest' } })
  await db.user.deleteMany({ where: { email: { endsWith: '@itest-orders.example' } } })
}

beforeAll(async () => {
  await cleanUp()
  await db.category.create({ data: { id: 'itest', slug: 'itest', name: 'Integration test' } })
  for (const id of [A, B]) {
    await db.product.create({
      data: {
        id,
        slug: id,
        name: id,
        description: 'test',
        pricePence: 500,
        categoryId: 'itest',
        imageUrl: '/none.svg',
        inventory: { create: { stock: 10 } },
      },
    })
  }
})

beforeEach(async () => {
  await db.order.deleteMany({ where: testOrders })
  await setStock(A, 10)
  await setStock(B, 10)
})

afterAll(async () => {
  await cleanUp()
  await db.$disconnect()
})

describe('recordPaidOrder', () => {
  it('saves the order, its lines, payment and history, and takes stock', async () => {
    expect(await recordPaidOrder(paid('1', [[A, 3], [B, 1]]))).toBe('created')

    const order = await getOrderBySession('cs_test_itest1')
    expect(order?.status).toBe('placed')
    expect(order?.items).toHaveLength(2)
    expect(order?.statusHistory.map((h) => h.status)).toEqual(['placed'])
    expect(await db.payment.count({ where: { orderId: order!.id, method: 'card', status: 'paid' } })).toBe(1)
    expect(await stock(A)).toBe(7)
    expect(await stock(B)).toBe(9)
  })

  it('does nothing when the same payment is delivered again', async () => {
    await recordPaidOrder(paid('2', [[A, 3]]))

    expect(await recordPaidOrder(paid('2', [[A, 3]]))).toBe('duplicate')
    expect(await stock(A)).toBe(7)
  })

  it('creates one order when the same payment arrives many times at once', async () => {
    const results = await Promise.all(Array.from({ length: 5 }, () => recordPaidOrder(paid('3', [[A, 2]]))))

    expect(results.filter((r) => r === 'created')).toHaveLength(1)
    expect(await db.order.count({ where: testOrders })).toBe(1)
    expect(await stock(A)).toBe(8)
  })

  it('lets only one of two simultaneous buyers have the last item', async () => {
    await setStock(A, 1)

    await Promise.all([recordPaidOrder(paid('4a', [[A, 1]])), recordPaidOrder(paid('4b', [[A, 1]]))])

    const statuses = (await db.order.findMany({ where: testOrders })).map((o) => o.status).sort()
    expect(statuses).toEqual(['placed', 'review'])
    expect(await stock(A)).toBe(0)
  })

  it('flags a part-oversold order and still takes the items that were available', async () => {
    await setStock(B, 1)

    await recordPaidOrder(paid('5', [[A, 2], [B, 2]]))

    const order = await getOrderBySession('cs_test_itest5')
    expect(order?.status).toBe('review')
    expect(await stock(A)).toBe(8)
    expect(await stock(B)).toBe(1)
  })

  it('writes nothing at all if any part fails', async () => {
    await expect(recordPaidOrder(paid('6', [[A, 1], ['itest-product-missing', 1]]))).rejects.toThrow()

    expect(await db.order.count({ where: testOrders })).toBe(0)
    expect(await stock(A)).toBe(10)
  })
})

describe('tracking', () => {
  it('records each status change', async () => {
    await recordPaidOrder(paid('7', [[A, 1]]))
    const { id } = (await getOrderBySession('cs_test_itest7'))!

    expect(await setOrderStatus(id, 'placed', 'packed')).toBe(true)
    // A second click carrying the old status changes nothing.
    expect(await setOrderStatus(id, 'placed', 'packed')).toBe(false)

    const order = await getOrderBySession('cs_test_itest7')
    expect(order?.status).toBe('packed')
    expect(order?.statusHistory.map((h) => h.status)).toEqual(['placed', 'packed'])
  })

  it('shows an order only to the customer who placed it', async () => {
    const [buyer, other] = await Promise.all(
      ['buyer', 'other'].map((name) => db.user.create({ data: { email: `${name}@itest-orders.example` } })),
    )
    await recordPaidOrder(paid('8', [[A, 1]], buyer.id))
    const { id } = (await getOrderBySession('cs_test_itest8'))!

    expect(await getOrderForUser(id, buyer.id)).not.toBeNull()
    expect(await getOrdersForUser(buyer.id)).toHaveLength(1)
    expect(await getOrderForUser(id, other.id)).toBeNull()
    expect(await getOrdersForUser(other.id)).toEqual([])
  })

  it('still saves a paid order if the account no longer exists', async () => {
    expect(await recordPaidOrder(paid('9', [[A, 1]], 'deleted-account'))).toBe('created')
    expect((await getOrderBySession('cs_test_itest9'))?.userId).toBeNull()
  })
})
