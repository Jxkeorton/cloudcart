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

/** Short reference shown to people. */
export const orderReference = (id: string) => id.slice(-8).toUpperCase()
