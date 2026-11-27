import type { Metadata } from 'next'
import AdminPage from '@/components/admin/AdminPage'
import AutoRefresh from '@/components/AutoRefresh'
import { Button } from '@/components/ui/button'
import { advanceOrderAction } from '@/lib/admin/actions'
import { requireAdmin } from '@/lib/auth/session'
import { listOrders } from '@/lib/db/admin'
import { formatDateTime, formatPrice } from '@/lib/format'
import { REVIEW_STATUS, STATUS_LABELS, nextStatus, orderReference } from '@/lib/order-status'

export const metadata: Metadata = { title: 'Manage orders', robots: { index: false } }

export default async function AdminOrders() {
  await requireAdmin('/admin/orders')
  const orders = await listOrders()

  return (
    <AdminPage title="Orders">
      <AutoRefresh seconds={10} />
      {orders.length === 0 ? (
        <p className="rounded-xl bg-surface/60 p-10 text-center text-muted-foreground">No orders yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] text-left">
            <thead>
              <tr className="border-b-2 border-surface-strong">
                {['Order', 'Placed', 'Items', 'Total', 'Status', 'Next step'].map((heading) => (
                  <th key={heading} scope="col" className="py-3 pr-4 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const reference = orderReference(order.id)
                const next = nextStatus(order.status)
                const action =
                  order.status === REVIEW_STATUS ? 'Approve order' : next && `Mark ${STATUS_LABELS[next].toLowerCase()}`
                return (
                  <tr key={order.id} className="border-b border-border">
                    <td className="py-3 pr-4 font-mono">{reference}</td>
                    <td className="py-3 pr-4">{formatDateTime(order.createdAt)}</td>
                    <td className="py-3 pr-4">
                      {order.items.map((i) => `${i.quantity} × ${i.nameSnapshot}`).join(', ')}
                    </td>
                    <td className="py-3 pr-4">{formatPrice(order.totalPence / 100)}</td>
                    <td className="py-3 pr-4 font-semibold">{STATUS_LABELS[order.status] ?? order.status}</td>
                    <td className="py-3">
                      {action && (
                        <form action={advanceOrderAction}>
                          <input type="hidden" name="id" value={order.id} />
                          <input type="hidden" name="from" value={order.status} />
                          <Button type="submit" size="sm" variant="outline" aria-label={`${action}: order ${reference}`}>
                            {action}
                          </Button>
                        </form>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminPage>
  )
}
