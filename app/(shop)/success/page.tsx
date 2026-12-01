import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CircleCheck } from 'lucide-react'
import AutoRefresh from '@/components/AutoRefresh'
import ClearCart from '@/components/ClearCart'
import Container from '@/components/Container'
import OrderSummary from '@/components/OrderSummary'
import { Button } from '@/components/ui/button'
import { getCurrentUser } from '@/lib/auth/session'
import { getOrderBySession } from '@/lib/db/orders'
import { logError } from '@/lib/log'
import { orderReference } from '@/lib/order-status'
import { getStripe } from '@/lib/stripe'

export const metadata: Metadata = { title: 'Order confirmed', robots: { index: false } }

type Props = { searchParams: Promise<{ session_id?: string }> }

function CouldNotConfirm() {
  return (
    <Container className="grid min-h-[60vh] place-items-center py-16">
      <div className="max-w-lg text-center">
        <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight uppercase italic text-ink-900">
          We couldn&apos;t confirm your order
        </h1>
        <p className="mt-4 text-lg text-ink-700">
          Your payment may still have gone through. Please{' '}
          <Link href="/contact" className="font-semibold text-brand-600 underline underline-offset-4">
            contact us
          </Link>{' '}
          before trying again.
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link href="/">Back to the shop</Link>
        </Button>
      </div>
    </Container>
  )
}

export default async function Success({ searchParams }: Props) {
  const { session_id } = await searchParams
  if (!session_id) redirect('/')

  // Only show the confirmation for a real, paid Checkout Session.
  let session: Awaited<ReturnType<ReturnType<typeof getStripe>['checkout']['sessions']['retrieve']>>
  try {
    session = await getStripe().checkout.sessions.retrieve(session_id)
  } catch (error) {
    // Stripe says the session doesn't exist: nothing to confirm.
    if ((error as { statusCode?: number }).statusCode === 404) redirect('/')
    // Anything else (outage, misconfiguration): the customer may well have paid, so don't dump them on the home page.
    logError('Could not retrieve Checkout Session', error)
    return <CouldNotConfirm />
  }
  if (session.payment_status !== 'paid') redirect('/')

  const email = session.customer_details?.email
  // Saved by the Stripe webhook, which can arrive a moment after the customer does.
  const order = await getOrderBySession(session.id)
  const user = await getCurrentUser()
  const canTrack = Boolean(order?.userId && order.userId === user?.id)

  return (
    <Container className="grid min-h-[60vh] place-items-center py-16">
      <ClearCart />
      <div className="animate-rise max-w-lg text-center">
        <CircleCheck className="mx-auto size-20 text-brand-500" strokeWidth={1.5} />
        <h1 className="mt-6 font-display text-6xl leading-[0.95] font-extrabold tracking-tight uppercase italic text-ink-900">
          Order confirmed
        </h1>
        <p className="mt-4 text-lg text-ink-700">
          {email ? (
            <>
              Thank you. Your test payment for <strong className="break-all">{email}</strong> was successful.
            </>
          ) : (
            'Thank you. Your test payment was successful.'
          )}
        </p>
        {order ? (
          <div className="mt-8">
            <p className="mb-3 font-semibold">Order {orderReference(order.id)}</p>
            <OrderSummary order={order} />
          </div>
        ) : (
          <p role="status" className="mt-6 rounded-xl bg-surface p-4">
            <AutoRefresh seconds={3} />
            We&apos;re saving your order. It will appear here in a moment.
          </p>
        )}
        {order && !order.userId && (
          <p className="mt-4 text-muted-foreground">
            You checked out as a guest. Sign in before your next order to track it here.
          </p>
        )}
        <p className="mt-4 text-muted-foreground">
          Questions about your order?{' '}
          <Link href="/contact" className="font-semibold text-brand-600 underline underline-offset-4">
            Contact us
          </Link>
          .
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {order && canTrack && (
            <Button asChild size="lg">
              <Link href={`/account/orders/${order.id}`}>Track this order</Link>
            </Button>
          )}
          <Button asChild size="lg" variant="outline">
            <Link href="/">Continue shopping</Link>
          </Button>
        </div>
      </div>
    </Container>
  )
}
