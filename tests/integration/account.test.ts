/** Downloading and erasing a person's data, against a real SQL Server. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { deleteUserAccount, exportUserData } from '@/lib/db/account'
import { getDb } from '@/lib/db/client'
import { recordPaidOrder } from '@/lib/db/orders'
import { createUser } from '@/lib/db/users'
import { addToWishlist } from '@/lib/db/wishlist'
import { requireLocalDatabase } from './local-database'

requireLocalDatabase()
const db = getDb()
const run = `${Date.now()}`
const product = 'itest-account-product'
const session = `cs_test_itestaccount${run}`
const cleanUp = async () => {
  await db.order.deleteMany({ where: { stripeSessionId: { startsWith: 'cs_test_itestaccount' } } })
  await db.product.deleteMany({ where: { id: product } })
  await db.category.deleteMany({ where: { id: 'itest-account' } })
  await db.user.deleteMany({ where: { email: { endsWith: '@itest-account.example' } } })
}

beforeAll(async () => {
  await cleanUp()
  await db.category.create({ data: { id: 'itest-account', slug: 'itest-account', name: 'Account test' } })
  await db.product.create({
    data: {
      id: product,
      slug: product,
      name: 'Account test product',
      description: 'test',
      pricePence: 500,
      categoryId: 'itest-account',
      imageUrl: '/none.svg',
      inventory: { create: { stock: 10 } },
    },
  })
})
afterAll(async () => {
  await cleanUp()
  await db.$disconnect()
})

describe('account data', () => {
  it('exports a person’s data without their password hash, then erases it but keeps the sale', async () => {
    const email = `person-${run}@itest-account.example`
    const user = (await createUser({ email, name: 'Person', passwordHash: 'secret-hash' }))!
    await addToWishlist(user.id, product)
    await recordPaidOrder({
      stripeSessionId: session,
      userId: user.id,
      totalPence: 1000,
      email,
      shipping: { name: 'Person', line1: '1 High St', line2: null, city: 'Leeds', postcode: 'LS1 1AA', country: 'GB' },
      payment: { method: 'card', stripePaymentIntent: null },
      items: [{ productId: product, name: 'Account test product', unitPricePence: 500, quantity: 2 }],
    })

    const exported = await exportUserData(user.id)
    expect(exported?.email).toBe(email)
    expect(exported?.orders).toHaveLength(1)
    expect(exported?.orders[0].shippingPostcode).toBe('LS1 1AA')
    expect(exported?.wishlistItems).toHaveLength(1)
    expect(JSON.stringify(exported)).not.toContain('secret-hash')

    await deleteUserAccount(user.id)

    expect(await db.user.findUnique({ where: { id: user.id } })).toBeNull()
    expect(await db.wishlistItem.count({ where: { userId: user.id } })).toBe(0)
    const order = await db.order.findUniqueOrThrow({ where: { stripeSessionId: session }, include: { items: true } })
    expect(order.totalPence).toBe(1000)
    expect(order.items).toHaveLength(1)
    expect([order.userId, order.email, order.shippingName, order.shippingLine1, order.shippingPostcode]).toEqual([
      null, null, null, null, null,
    ])
  })
})
