import { Check, TriangleAlert } from 'lucide-react'
import { formatDateTime } from '@/lib/format'
import { ORDER_STEPS, REVIEW_STATUS, STATUS_LABELS } from '@/lib/order-status'
import { cn } from '@/lib/utils'
import type { OrderWithDetails } from '@/lib/db/orders'

/** The order's journey. Steps that have happened show when, taken from the status history. */
export default function OrderTimeline({ order }: { order: OrderWithDetails }) {
  const reachedAt = (status: string) =>
    order.statusHistory.find((entry) => entry.status === status)?.changedAt

  return (
    <div>
      {order.status === REVIEW_STATUS && (
        <p role="alert" className="mb-6 flex gap-3 rounded-xl bg-surface p-4">
          <TriangleAlert className="size-6 shrink-0 text-brand-600" />
          Something in this order sold out while you were paying. We are reviewing it.
        </p>
      )}
      <ol aria-label="Order progress">
        {ORDER_STEPS.map((step) => {
          const at = reachedAt(step)
          return (
            <li
              key={step}
              aria-current={order.status === step ? 'step' : undefined}
              className="flex gap-4 pb-6 last:pb-0"
            >
              <span
                className={cn(
                  'grid size-9 shrink-0 place-items-center rounded-full border-2',
                  at ? 'border-brand-500 bg-brand-500 text-white' : 'border-surface-strong',
                )}
              >
                {at && <Check className="size-5" aria-hidden="true" />}
              </span>
              <span>
                <span className={cn('block font-semibold', !at && 'text-muted-foreground')}>
                  {STATUS_LABELS[step]}
                </span>
                <span className="text-sm text-muted-foreground">
                  {at ? formatDateTime(at) : 'Not yet'}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
