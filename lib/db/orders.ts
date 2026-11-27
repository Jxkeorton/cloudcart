/** Reading and writing orders. Like the rest of lib/db, this is the only place with order queries. */
import type { Prisma } from '@/lib/generated/prisma/client'
import { REVIEW_STATUS } from '@/lib/order-status'
import { getDb } from './client'

/** A payment Stripe has confirmed, in the shape we store it. */
export interface PaidOrder {
  stripeSessionId: string
  /** The signed-in customer who started checkout, or null for a guest. */
  userId: string | null
  totalPence: number
  email: string | null
  shipping: {
    name: string | null
    line1: string | null
    line2: string | null
    city: string | null
    postcode: string | null
    country: string | null
  }
  payment: { method: string; stripePaymentIntent: string | null }
  items: { productId: string; name: string; unitPricePence: number; quantity: number }[]
}

/**
 * Saves a paid order and takes the items out of stock, all in one transaction: either everything
 * is written or nothing is. Safe to call any number of times for the same payment, because Stripe
 * may deliver the same event more than once, even at the same moment.
 */
export async function recordPaidOrder(order: PaidOrder): Promise<'created' | 'duplicate'> {
  const db = getDb()
  const alreadySaved = () =>
    db.order.findUnique({ where: { stripeSessionId: order.stripeSessionId }, select: { id: true } })

  if (await alreadySaved()) return 'duplicate'

  // Always update stock rows in the same order, so two orders cannot deadlock each other.
  const items = [...order.items].sort((a, b) => a.productId.localeCompare(b.productId))

  try {
    await db.$transaction(
      async (tx) => {
        let oversold = false
        for (const { productId, quantity } of items) {
          // The guarded update: "subtract the quantity only where enough is left". The database
          // checks and subtracts in one step, so two buyers cannot both take the last item.
          const { count } = await tx.inventory.updateMany({
            where: { productId, stock: { gte: quantity } },
            data: { stock: { decrement: quantity } },
          })
          if (count === 0) oversold = true
        }

        // The money has been taken, so an oversold order is still saved, and flagged for a person.
        const statuses = oversold ? ['placed', REVIEW_STATUS] : ['placed']

        // The account may have been removed since checkout began.
        const user = order.userId
          ? await tx.user.findUnique({ where: { id: order.userId }, select: { id: true } })
          : null

        await tx.order.create({
          data: {
            stripeSessionId: order.stripeSessionId,
            userId: user?.id ?? null,
            status: statuses[statuses.length - 1],
            totalPence: order.totalPence,
            email: order.email,
            shippingName: order.shipping.name,
            shippingLine1: order.shipping.line1,
            shippingLine2: order.shipping.line2,
            shippingCity: order.shipping.city,
            shippingPostcode: order.shipping.postcode,
            shippingCountry: order.shipping.country,
            items: {
              create: items.map((item) => ({
                productId: item.productId,
                nameSnapshot: item.name,
                unitPricePence: item.unitPricePence,
                quantity: item.quantity,
              })),
            },
            statusHistory: { create: statuses.map((status) => ({ status })) },
            payments: {
              create: {
                provider: 'stripe',
                method: order.payment.method,
                amountPence: order.totalPence,
                status: 'paid',
                stripePaymentIntent: order.payment.stripePaymentIntent,
              },
            },
          },
        })
      },
      { timeout: 15_000 },
    )
    return 'created'
  } catch (error) {
    // If another copy of this event saved the order first, the unique Stripe session id made this
    // transaction fail and roll back, stock changes included. That is the expected outcome.
    if (await alreadySaved()) return 'duplicate'
    throw error
  }
}

const orderDetails = {
  items: { orderBy: { nameSnapshot: 'asc' } },
  statusHistory: { orderBy: { changedAt: 'asc' } },
} satisfies Prisma.OrderInclude

export type OrderWithDetails = Prisma.OrderGetPayload<{ include: typeof orderDetails }>

export function getOrderBySession(stripeSessionId: string) {
  return getDb().order.findUnique({ where: { stripeSessionId }, include: orderDetails })
}

/** A customer's orders, newest first. */
export function getOrdersForUser(userId: string) {
  return getDb().order.findMany({
    where: { userId },
    include: orderDetails,
    orderBy: { createdAt: 'desc' },
  })
}

/** One order, only if it belongs to this customer. */
export function getOrderForUser(id: string, userId: string) {
  return getDb().order.findFirst({ where: { id, userId }, include: orderDetails })
}

/**
 * Moves an order from one status to another and records when, which is what the tracking timeline
 * shows. Returns false, changing nothing, if the order is no longer in the `from` status, so two
 * clicks (or two administrators) cannot skip a step.
 */
export function setOrderStatus(orderId: string, from: string, to: string) {
  return getDb().$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({ where: { id: orderId, status: from }, data: { status: to } })
    if (count === 0) return false
    await tx.orderStatusHistory.create({ data: { orderId, status: to } })
    return true
  })
}

/** Latest payments for the admin view. Deliberately returns no customer details. */
export function listPayments(limit = 100) {
  return getDb().payment.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { order: { select: { id: true, status: true } } },
  })
}
