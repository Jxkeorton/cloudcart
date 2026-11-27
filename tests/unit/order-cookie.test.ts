import { describe, expect, it } from 'vitest'
import { addToOrderCookie, parseOrderCookie } from '@/lib/order-cookie'

describe('order cookie', () => {
  it('reads only values shaped like test-mode session ids', () => {
    expect(parseOrderCookie('cs_test_abc,%27 OR 1=1,cs_live_x,,cs_test_def')).toEqual([
      'cs_test_abc',
      'cs_test_def',
    ])
    expect(parseOrderCookie(undefined)).toEqual([])
  })

  it('puts the newest first without repeating it', () => {
    expect(addToOrderCookie('cs_test_a,cs_test_b', 'cs_test_b')).toBe('cs_test_b,cs_test_a')
  })

  it('remembers at most twenty', () => {
    const old = Array.from({ length: 30 }, (_, i) => `cs_test_${i}`).join(',')
    expect(parseOrderCookie(addToOrderCookie(old, 'cs_test_new'))).toHaveLength(20)
  })
})
