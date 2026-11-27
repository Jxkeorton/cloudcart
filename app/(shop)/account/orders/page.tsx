import type { Metadata } from 'next'
import Link from 'next/link'
import AutoRefresh from '@/components/AutoRefresh'
import Container from '@/components/Container'
import SectionHeading from '@/components/SectionHeading'
import { Button } from '@/components/ui/button'
import { getBrowserSessionIds } from '@/lib/browser-orders'
import { getOrdersForSessions } from '@/lib/db/orders'
import { formatDateTime, formatPrice } from '@/lib/format'
import { STATUS_LABELS, orderReference } from '@/lib/order-status'

export const metadata: Metadata = { title: 'Your orders', robots: { index: false } }

export default async function Orders() {
  const sessionIds = await getBrowserSessionIds()
  const orders = sessionIds.length > 0 ? await getOrdersForSessions(sessionIds) : []

  return (
    <Container className="py-12 md:py-16">
      <SectionHeading as="h1" title="Your orders" className="mb-10">
        Orders placed in this browser appear here.
      </SectionHeading>

      {orders.length === 0 ? (
        <div className="rounded-xl bg-surface/60 p-10 text-center">
          <p className="text-muted-foreground">No orders yet.</p>
          <Button asChild className="mt-4">
            <Link href="/#products">Browse products</Link>
          </Button>
        </div>
      ) : (
        <>
          <AutoRefresh />
          <ul className="grid gap-4">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/account/orders/${order.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-surface-strong p-5 transition-colors hover:border-brand-500"
                >
                  <span>
                    <span className="block font-semibold">Order {orderReference(order.id)}</span>
                    <span className="text-sm text-muted-foreground">{formatDateTime(order.createdAt)}</span>
                  </span>
                  <span className="font-semibold">{STATUS_LABELS[order.status] ?? order.status}</span>
                  <span className="font-display text-2xl font-extrabold italic">
                    {formatPrice(order.totalPence / 100)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Container>
  )
}
