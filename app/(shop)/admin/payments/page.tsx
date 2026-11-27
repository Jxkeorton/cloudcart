import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AutoRefresh from '@/components/AutoRefresh'
import Container from '@/components/Container'
import SectionHeading from '@/components/SectionHeading'
import { listPayments } from '@/lib/db/orders'
import { formatDateTime, formatPrice } from '@/lib/format'
import { STATUS_LABELS, orderReference } from '@/lib/order-status'

export const metadata: Metadata = { title: 'Payments', robots: { index: false } }

const METHOD_LABELS: Record<string, string> = {
  card: 'Card',
  link: 'Link',
  apple_pay: 'Apple Pay',
  google_pay: 'Google Pay',
}

export default async function Payments() {
  // Off unless deliberately switched on, because there is no admin sign-in yet.
  if (process.env.PAYMENTS_ADMIN_ENABLED !== 'true') notFound()

  const payments = await listPayments()

  return (
    <Container className="py-12 md:py-16">
      <AutoRefresh seconds={10} />
      <SectionHeading as="h1" eyebrow="Admin" title="Payments" className="mb-10">
        Virtual payments taken in Stripe test mode, newest first.
      </SectionHeading>

      {payments.length === 0 ? (
        <p className="rounded-xl bg-surface/60 p-10 text-center text-muted-foreground">No payments yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left">
            <thead>
              <tr className="border-b-2 border-surface-strong">
                {['Date', 'Order', 'Method', 'Amount', 'Payment', 'Order status'].map((heading) => (
                  <th key={heading} scope="col" className="py-3 pr-4 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id} className="border-b border-border">
                  <td className="py-3 pr-4">{formatDateTime(payment.createdAt)}</td>
                  <td className="py-3 pr-4 font-mono">{orderReference(payment.order.id)}</td>
                  <td className="py-3 pr-4">{METHOD_LABELS[payment.method] ?? payment.method}</td>
                  <td className="py-3 pr-4">{formatPrice(payment.amountPence / 100)}</td>
                  <td className="py-3 pr-4 capitalize">{payment.status}</td>
                  <td className="py-3 pr-4">{STATUS_LABELS[payment.order.status] ?? payment.order.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Container>
  )
}
