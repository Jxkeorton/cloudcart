import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import AutoRefresh from '@/components/AutoRefresh'
import Container from '@/components/Container'
import OrderSummary from '@/components/OrderSummary'
import OrderTimeline from '@/components/OrderTimeline'
import SectionHeading from '@/components/SectionHeading'
import { requireUser } from '@/lib/auth/session'
import { getOrderForUser } from '@/lib/db/orders'
import { formatDateTime } from '@/lib/format'
import { orderReference } from '@/lib/order-status'

export const metadata: Metadata = { title: 'Order tracking', robots: { index: false } }

type Props = { params: Promise<{ id: string }> }

export default async function OrderPage({ params }: Props) {
  const { id } = await params
  // Someone else's order looks exactly like one that does not exist.
  const user = await requireUser(`/account/orders/${encodeURIComponent(id)}`)
  const order = await getOrderForUser(id, user.id)
  if (!order) notFound()

  return (
    <Container className="py-8 md:py-12">
      {order.status !== 'delivered' && <AutoRefresh />}
      <Link
        href="/account/orders"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-ink-700 hover:text-brand-600"
      >
        <ArrowLeft className="size-4" />
        Your orders
      </Link>

      <SectionHeading as="h1" title={`Order ${orderReference(order.id)}`} className="mb-10">
        Placed {formatDateTime(order.createdAt)}. This page updates by itself.
      </SectionHeading>

      <div className="grid gap-10 md:grid-cols-2">
        <OrderTimeline order={order} />
        <OrderSummary order={order} />
      </div>
    </Container>
  )
}
