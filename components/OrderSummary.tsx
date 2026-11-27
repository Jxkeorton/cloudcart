import { formatPrice } from '@/lib/format'
import type { OrderWithDetails } from '@/lib/db/orders'

/** What was bought and what it cost, using the names and prices saved at the time of sale. */
export default function OrderSummary({ order }: { order: OrderWithDetails }) {
  return (
    <div className="rounded-2xl border-2 border-surface-strong p-5 text-left">
      <ul className="divide-y divide-border">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 py-3">
            <span>
              {item.quantity} × {item.nameSnapshot}
            </span>
            <span className="font-semibold">{formatPrice((item.unitPricePence * item.quantity) / 100)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between gap-4 border-t-2 border-surface-strong pt-3 text-lg font-bold">
        <span>Total paid</span>
        <span>{formatPrice(order.totalPence / 100)}</span>
      </p>
    </div>
  )
}
