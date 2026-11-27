import { NextResponse } from 'next/server'
import { z } from 'zod'
import type Stripe from 'stripe'
import { getStripe } from '@/lib/stripe'
import { getProductsForCheckout } from '@/lib/db'
import { MAX_QUANTITY } from '@/lib/constants'

const bodySchema = z.object({
  items: z
    .array(z.object({ id: z.string().min(1), quantity: z.number().int().min(1).max(MAX_QUANTITY) }))
    .min(1)
    .max(50),
})

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail('Invalid cart.', 400)

  // Merge duplicate ids so a product can't appear twice with different quantities.
  const quantities = new Map<string, number>()
  for (const { id, quantity } of parsed.data.items) {
    quantities.set(id, Math.min(MAX_QUANTITY, (quantities.get(id) ?? 0) + quantity))
  }

  try {
    // Name, price and stock always come from the database, never from the browser.
    const products = await getProductsForCheckout([...quantities.keys()])
    const byId = new Map(products.map((p) => [p.id, p]))

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = []
    for (const [id, quantity] of quantities) {
      const product = byId.get(id)
      if (!product) return fail('An item in your cart is no longer available.', 409)
      if (product.stock <= 0) return fail(`${product.name} is sold out.`, 409)
      if (product.stock < quantity) {
        return fail(`Only ${product.stock} of ${product.name} left. Lower the quantity.`, 409)
      }

      lineItems.push({
        price_data: {
          currency: 'gbp',
          product_data: {
            name: product.name,
            // Stripe fetches images itself, so only a public https URL is any use to it.
            images: product.imageUrl.startsWith('https://') ? [product.imageUrl] : [],
          },
          unit_amount: Math.round(product.price * 100),
        },
        // The customer can change the quantity on Stripe's page, so cap it at what is in stock.
        adjustable_quantity: { enabled: true, minimum: 1, maximum: Math.min(MAX_QUANTITY, product.stock) },
        quantity,
      })
    }

    // Where Stripe sends the customer afterwards. A self-hosted Next.js server builds request.url
    // from its own hostname and port, not the public address, so SITE_URL must be set on Azure.
    const origin = process.env.SITE_URL || new URL(request.url).origin
    // Optional: a shipping rate (shr_...) created in the Stripe test dashboard.
    const shippingRate = process.env.STRIPE_SHIPPING_RATE_ID
    const session = await getStripe().checkout.sessions.create({
      submit_type: 'pay',
      mode: 'payment',
      allowed_payment_method_types: ['card'],
      billing_address_collection: 'required',
      shipping_address_collection: { allowed_countries: ['GB'] },
      ...(shippingRate ? { shipping_options: [{ shipping_rate: shippingRate }] } : {}),
      line_items: lineItems,
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/`,
      automatic_tax: { enabled: true },
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Checkout failed', error)
    return fail('Could not start checkout. Please try again.', 500)
  }
}
