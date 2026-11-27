// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

// A fresh module each time, because the Stripe client is cached after the first call.
const load = async () => {
  vi.resetModules()
  return (await import('@/lib/stripe')).getStripe
}

afterEach(() => vi.unstubAllEnvs())

describe('getStripe', () => {
  it('needs a key', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', '')
    expect(await load()).toThrow('not set')
  })

  it('refuses a live-mode key', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_live_example')
    expect(await load()).toThrow('test-mode')
  })

  it('accepts a test-mode key', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_example')
    expect(await load()).not.toThrow()
  })
})
