/** Small database jobs for browser tests, run as: npx tsx tests/e2e/database.ts <job> <value> */
import { existsSync } from 'node:fs'
import { getDb } from '@/lib/db/client'
import { recordPaidOrder } from '@/lib/db/orders'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

async function main() {
  const [job, value] = process.argv.slice(2)
  const db = getDb()
  try {
    if (job === 'seed-order') {
      // A paid order for this customer, as the Stripe webhook would save it.
      const user = await db.user.findUniqueOrThrow({ where: { email: value } })
      await recordPaidOrder({
        stripeSessionId: `cs_test_e2e${Date.now()}${Math.floor(Math.random() * 1e6)}`,
        userId: user.id,
        totalPence: 1200,
        email: value,
        shipping: { name: null, line1: null, line2: null, city: null, postcode: null, country: null },
        payment: { method: 'card', stripePaymentIntent: null },
        items: [{ productId: 'p09', name: 'Beanie Hat', unitPricePence: 1200, quantity: 1 }],
      })
    }
    if (job === 'clean-up') {
      // Remove the order made above (returning its stock) and any products the test added.
      const orders = await db.order.findMany({ where: { email: value }, include: { items: true } })
      for (const order of orders) {
        for (const item of order.items) {
          await db.inventory.update({ where: { productId: item.productId }, data: { stock: { increment: item.quantity } } })
        }
        await db.order.delete({ where: { id: order.id } })
      }
      await db.product.deleteMany({ where: { description: value } })
    }
  } finally {
    await db.$disconnect()
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
