import Stripe from 'stripe'

let stripe: Stripe | undefined

export function getStripe() {
  if (!stripe) {
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) throw new Error('STRIPE_SECRET_KEY is not set')
    // This is a coursework demo: refuse anything except a test-mode key, so no real money can move.
    if (!key.startsWith('sk_test_')) {
      throw new Error('STRIPE_SECRET_KEY must be a test-mode key (sk_test_...)')
    }
    stripe = new Stripe(key)
  }
  return stripe
}
