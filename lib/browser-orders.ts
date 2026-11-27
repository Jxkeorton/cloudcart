import { cookies } from 'next/headers'
import { ORDER_COOKIE, parseOrderCookie } from '@/lib/order-cookie'

/** The checkout sessions started from the browser making this request. */
export async function getBrowserSessionIds() {
  return parseOrderCookie((await cookies()).get(ORDER_COOKIE)?.value)
}
