// @vitest-environment node
import { randomBytes } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { decrypt, encrypt } from '@/lib/auth/encryption'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { clientIp } from '@/lib/auth/request-ip'
import { safeNext } from '@/lib/auth/safe-next'

afterEach(() => vi.unstubAllEnvs())

describe('passwords', () => {
  it('stores an Argon2id hash and checks against it', async () => {
    const stored = await hashPassword('correct horse battery')

    expect(stored).toMatch(/^\$argon2id\$/)
    expect(stored).not.toContain('correct horse')
    expect(await verifyPassword(stored, 'correct horse battery')).toBe(true)
    expect(await verifyPassword(stored, 'wrong password')).toBe(false)
  })

  it('is false when there is no stored hash', async () => {
    expect(await verifyPassword(null, 'anything')).toBe(false)
  })
})

describe('encryption', () => {
  beforeEach(() => vi.stubEnv('MFA_ENCRYPTION_KEY', randomBytes(32).toString('base64')))

  it('round-trips and never produces the same output twice', () => {
    const first = encrypt('SECRET')

    expect(decrypt(first)).toBe('SECRET')
    expect(encrypt('SECRET')).not.toBe(first)
    expect(first).not.toContain('SECRET')
  })

  it('refuses a value that has been altered', () => {
    const [iv, tag, data] = encrypt('SECRET').split('.')
    const altered = Buffer.from(data, 'base64')
    altered[0] ^= 1

    expect(() => decrypt([iv, tag, altered.toString('base64')].join('.'))).toThrow()
  })

  it('refuses to work with a missing or short key', () => {
    vi.stubEnv('MFA_ENCRYPTION_KEY', 'too-short')
    expect(() => encrypt('x')).toThrow('MFA_ENCRYPTION_KEY')
  })
})

describe('safeNext', () => {
  it.each(['/', '/account', '/account/orders/abc?x=1'])('allows %s', (path) => {
    expect(safeNext(path)).toBe(path)
  })

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/a\\b',
    '/\t/evil.example',
    'javascript:alert(1)',
    '',
    undefined,
  ])('replaces %s', (value) => {
    expect(safeNext(value)).toBe('/account')
  })
})

describe('clientIp', () => {
  it('uses the address added last, without any port', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '1.1.1.1, 203.0.113.9:5123' }))).toBe('203.0.113.9')
    expect(clientIp(new Headers({ 'x-forwarded-for': '2001:db8::1' }))).toBe('2001:db8::1')
    expect(clientIp(new Headers())).toBe('unknown')
  })
})
