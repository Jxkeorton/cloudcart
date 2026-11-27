/**
 * Until sign-in exists, a browser is shown only the orders it placed itself. Checkout stores the
 * Stripe session id in a cookie. Those ids are long and random, so they cannot be guessed, and the
 * cookie is httpOnly, so page scripts cannot read it. It is needed for the site to work, so it is
 * not a tracking cookie.
 */
export const ORDER_COOKIE = 'cloudcart_orders'
const MAX_REMEMBERED = 20

export const parseOrderCookie = (value?: string) =>
  (value ?? '').split(',').filter((id) => /^cs_test_[A-Za-z0-9]+$/.test(id))

/** The new cookie value, newest first. */
export const addToOrderCookie = (value: string | undefined, sessionId: string) =>
  [sessionId, ...parseOrderCookie(value).filter((id) => id !== sessionId)]
    .slice(0, MAX_REMEMBERED)
    .join(',')

export const orderCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 60 * 60 * 24 * 30,
}
