/** The normal journey of an order, in the order the tracking timeline shows it. */
export const ORDER_STEPS = ['placed', 'packed', 'shipped', 'delivered'] as const

/** Set instead of continuing when something sold out between checkout and payment. */
export const REVIEW_STATUS = 'review'

export const STATUS_LABELS: Record<string, string> = {
  placed: 'Order placed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  review: 'Being reviewed',
}

/**
 * The status an administrator can move an order to next, or null at the end of the journey.
 * Approving a reviewed order puts it back at the start.
 */
export function nextStatus(status: string): string | null {
  if (status === REVIEW_STATUS) return 'placed'
  const index = ORDER_STEPS.findIndex((step) => step === status)
  return index === -1 ? null : (ORDER_STEPS[index + 1] ?? null)
}

/** Short reference shown to people. */
export const orderReference = (id: string) => id.slice(-8).toUpperCase()
