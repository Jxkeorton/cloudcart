import { afterEach, describe, expect, it, vi } from 'vitest'
import { logError } from '@/lib/log'

afterEach(() => vi.restoreAllMocks())

describe('logError', () => {
  it('writes the kind and message, not the whole error object', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = Object.assign(new Error('No such session'), {
      code: 'resource_missing',
      headers: { authorization: 'Bearer sk_test_secret' },
    })

    logError('Checkout failed', error)

    expect(spy).toHaveBeenCalledTimes(1)
    const [line, ...rest] = spy.mock.calls[0]
    expect(rest).toEqual([])
    expect(line).toBe('Checkout failed: Error [resource_missing]: No such session')
    expect(String(line)).not.toContain('sk_test_secret')
  })

  it('copes with things that are not errors', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logError('Odd', 'just text')
    expect(spy).toHaveBeenCalledWith('Odd: string: just text')
  })
})
