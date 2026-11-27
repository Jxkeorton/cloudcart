/**
 * Moves an order to its next tracking step, to demonstrate live order tracking until the admin
 * page exists.
 *   npm run order:advance                  lists recent orders
 *   npm run order:advance -- AB12CD34      advances the order with that reference
 */
import { existsSync } from 'node:fs'
import { getDb } from '@/lib/db/client'
import { setOrderStatus } from '@/lib/db/orders'
import { ORDER_STEPS, orderReference } from '@/lib/order-status'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

async function main() {
  const db = getDb()
  try {
    const orders = await db.order.findMany({ orderBy: { createdAt: 'desc' }, take: 20 })
    const reference = process.argv[2]?.toUpperCase()

    if (!reference) {
      for (const order of orders) console.log(orderReference(order.id), order.status)
      if (orders.length === 0) console.log('No orders yet.')
      return
    }

    const order = orders.find((o) => orderReference(o.id) === reference)
    if (!order) throw new Error(`No recent order with reference ${reference}`)

    const next = ORDER_STEPS[ORDER_STEPS.findIndex((step) => step === order.status) + 1]
    if (order.status === 'review' || !next) {
      throw new Error(`Order ${reference} is "${order.status}" and cannot be advanced`)
    }
    await setOrderStatus(order.id, next)
    console.log(`${reference}: ${order.status} -> ${next}`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
