import type Stripe from 'stripe'
import { getStripe } from '@/lib/stripe'
import type { PaidOrder } from '@/lib/db/orders'

/** Marks checkout sessions created by this app, so events from anything else are ignored. */
export const APP_TAG = 'cloudcart'

/** Wallets such as Apple Pay arrive as a card with a "wallet" type; otherwise use the method type. */
function paymentMethodName(intent: Stripe.PaymentIntent | string | null) {
  const method = typeof intent === 'object' ? intent?.payment_method : null
  if (!method || typeof method === 'string') return 'unknown'
  return method.card?.wallet?.type ?? method.type
}

/**
 * Asks Stripe what was actually bought and paid for. Nothing is taken from the browser, and the
 * quantities come from Stripe because the customer can change them on the payment page.
 * Returns null if the session is not one of ours or has not been paid.
 */
export async function getPaidOrder(sessionId: string): Promise<PaidOrder | null> {
  const stripe = getStripe()
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['payment_intent.payment_method'],
  })
  if (session.metadata?.app !== APP_TAG || session.payment_status !== 'paid') return null

  // A cart holds at most 50 different products, so one page of 100 is always enough.
  const lines = await stripe.checkout.sessions.listLineItems(sessionId, {
    limit: 100,
    expand: ['data.price.product'],
  })

  const items = lines.data.map((line) => {
    const product = line.price?.product
    const productId =
      typeof product === 'object' && 'metadata' in product ? product.metadata.productId : undefined
    const unitPricePence = line.price?.unit_amount
    if (!productId || unitPricePence == null || !line.quantity) {
      throw new Error('A checkout line is missing its product, price or quantity')
    }
    return { productId, name: line.description ?? '', unitPricePence, quantity: line.quantity }
  })

  const shipping = session.collected_information?.shipping_details
  const intent = session.payment_intent

  return {
    stripeSessionId: session.id,
    // Set by our own checkout route from the signed-in session, so it can be trusted.
    userId: session.metadata.userId || null,
    totalPence: session.amount_total ?? 0,
    email: session.customer_details?.email ?? null,
    shipping: {
      name: shipping?.name ?? null,
      line1: shipping?.address.line1 ?? null,
      line2: shipping?.address.line2 ?? null,
      city: shipping?.address.city ?? null,
      postcode: shipping?.address.postal_code ?? null,
      country: shipping?.address.country ?? null,
    },
    payment: {
      method: paymentMethodName(intent),
      stripePaymentIntent: typeof intent === 'string' ? intent : (intent?.id ?? null),
    },
    items,
  }
}
