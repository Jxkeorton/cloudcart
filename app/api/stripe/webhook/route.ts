import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { getStripe } from '@/lib/stripe'
import { getPaidOrder } from '@/lib/stripe-order'
import { recordPaidOrder } from '@/lib/db/orders'
import { logError } from '@/lib/log'

const reply = (body: object, status = 200) => NextResponse.json(body, { status })

/**
 * Stripe calls this after something happens to a checkout. It is how orders get saved, even if the
 * customer closes the tab straight after paying.
 * A non-2xx reply makes Stripe try again later, so temporary faults (such as the database waking
 * up) do not lose orders.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) {
    console.error('STRIPE_WEBHOOK_SECRET is not set')
    return reply({ error: 'Webhook is not configured.' }, 500)
  }

  // Anyone can call a public URL, so check Stripe's signature first. It is calculated over the
  // exact text Stripe sent, which is why the body is read raw and not parsed as JSON.
  const payload = await request.text()
  let event: Stripe.Event
  try {
    const signature = request.headers.get('stripe-signature') ?? ''
    event = getStripe().webhooks.constructEvent(payload, signature, secret)
  } catch {
    return reply({ error: 'Invalid signature.' }, 400)
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      // Sent later by payment methods that take a while to confirm.
      case 'checkout.session.async_payment_succeeded': {
        const order = await getPaidOrder(event.data.object.id)
        if (order) {
          const result = await recordPaidOrder(order)
          // The event id is safe to log. The session id is not: it gives access to the order.
          console.log(`Event ${event.id}: order ${result}`)
        }
        break
      }
      case 'checkout.session.expired':
        // Nothing to undo: stock is only taken once a payment succeeds.
        console.log(`Event ${event.id}: checkout expired without payment`)
        break
    }
  } catch (error) {
    logError(`Event ${event.id} failed`, error)
    return reply({ error: 'Could not process the event.' }, 500)
  }

  return reply({ received: true })
}
