import { describe, expect, it } from 'vitest'
import { formatPrice } from '@/lib/format'

describe('formatPrice', () => {
  it('drops the pence for whole pounds', () => {
    expect(formatPrice(2)).toBe('£2')
    expect(formatPrice(40)).toBe('£40')
  })

  it('keeps two decimals for fractional prices', () => {
    expect(formatPrice(12.5)).toBe('£12.50')
    expect(formatPrice(0.99)).toBe('£0.99')
  })
})
