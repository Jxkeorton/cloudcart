// @vitest-environment node
// The rules for signing in, with the database replaced.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const users = {
  findUserForSignIn: vi.fn(),
  findUserById: vi.fn(),
  findUserIdByAccount: vi.fn(),
  findUserIdByEmail: vi.fn(),
  createUserWithAccount: vi.fn(),
}
const rateLimit = { allowAttempt: vi.fn(), clearAttempts: vi.fn() }
const checkMfaCode = vi.fn()
const verifyPassword = vi.fn()
const auth = vi.fn()

vi.mock('@/lib/db/users', () => users)
vi.mock('@/lib/db/rate-limit', () => rateLimit)
vi.mock('@/lib/auth/mfa', () => ({ checkMfaCode }))
vi.mock('@/lib/auth/password', () => ({ verifyPassword }))
vi.mock('@/auth', () => ({ auth }))
vi.mock('next-auth', () => ({ CredentialsSignin: class extends Error {} }))

const { authorizeCredentials, TooManyAttempts } = await import('@/lib/auth/credentials')
const { callbacks } = await import('@/lib/auth/callbacks')
const { getSessionState } = await import('@/lib/auth/session')

const input = { email: ' Buyer@Example.com ', password: 'a long password' }
const account = { id: 'u1', email: 'buyer@example.com', name: 'Buyer', passwordHash: 'hash' }

beforeEach(() => {
  rateLimit.allowAttempt.mockResolvedValue(true)
  users.findUserForSignIn.mockResolvedValue(account)
  verifyPassword.mockResolvedValue(true)
})
afterEach(() => vi.resetAllMocks())

describe('email and password', () => {
  it('returns the user without the password hash', async () => {
    expect(await authorizeCredentials(input, '1.2.3.4')).toEqual({
      id: 'u1',
      email: 'buyer@example.com',
      name: 'Buyer',
    })
    expect(users.findUserForSignIn).toHaveBeenCalledWith('buyer@example.com')
    expect(rateLimit.clearAttempts).toHaveBeenCalledWith('signin:email:buyer@example.com')
  })

  it('returns nothing for a wrong password', async () => {
    verifyPassword.mockResolvedValue(false)

    expect(await authorizeCredentials(input, '1.2.3.4')).toBeNull()
    expect(rateLimit.clearAttempts).not.toHaveBeenCalled()
  })

  it('still checks a password for an unknown email, then returns nothing', async () => {
    users.findUserForSignIn.mockResolvedValue(null)
    verifyPassword.mockResolvedValue(false)

    expect(await authorizeCredentials(input, '1.2.3.4')).toBeNull()
    expect(verifyPassword).toHaveBeenCalled()
  })

  it('rejects badly formed input without touching the database', async () => {
    expect(await authorizeCredentials({ email: 'nope', password: '' }, '1.2.3.4')).toBeNull()
    expect(users.findUserForSignIn).not.toHaveBeenCalled()
  })

  it('stops before checking the password when there are too many attempts', async () => {
    rateLimit.allowAttempt.mockResolvedValue(false)

    await expect(authorizeCredentials(input, '1.2.3.4')).rejects.toBeInstanceOf(TooManyAttempts)
    expect(verifyPassword).not.toHaveBeenCalled()
  })
})

type JwtArgs = Parameters<typeof callbacks.jwt>[0]
const jwt = (args: Record<string, unknown>) => callbacks.jwt(args as unknown as JwtArgs)

describe('session token', () => {
  it('starts every sign-in without a verified code', async () => {
    const token = await jwt({ token: { mfaVerified: true }, user: { id: 'u1' }, account: { provider: 'credentials' } })

    expect(token).toMatchObject({ userId: 'u1', mfaVerified: false })
  })

  it("uses our own user id for Google, not Google's", async () => {
    users.findUserIdByAccount.mockResolvedValue('u9')
    const token = await jwt({
      token: {},
      user: { id: 'random' },
      account: { provider: 'google', providerAccountId: 'sub1' },
    })

    expect(token).toMatchObject({ userId: 'u9', mfaVerified: false })
  })

  it('ignores anything else a browser sends in an update', async () => {
    const token = await jwt({
      token: { userId: 'u1', mfaVerified: false },
      trigger: 'update',
      session: { mfaVerified: true, userId: 'admin', isAdmin: true },
    })

    expect(token).toEqual({ userId: 'u1', mfaVerified: false })
    expect(checkMfaCode).not.toHaveBeenCalled()
  })

  it.each([
    ['ok', true],
    ['wrong', false],
    ['rate_limited', false],
  ])('a code that is %s sets verified to %s', async (result, verified) => {
    checkMfaCode.mockResolvedValue(result)
    const token = await jwt({ token: { userId: 'u1', mfaVerified: false }, trigger: 'update', session: { mfaCode: '123456' } })

    expect(token?.mfaVerified).toBe(verified)
    expect(checkMfaCode).toHaveBeenCalledWith('u1', '123456')
  })

  it('turns away a Google sign-in that clashes with a password account', async () => {
    users.findUserIdByAccount.mockResolvedValue(null)
    users.findUserIdByEmail.mockResolvedValue({ id: 'u1' })

    const result = await callbacks.signIn({
      account: { provider: 'google' },
      profile: { sub: 's', email: 'buyer@example.com', email_verified: true },
    } as unknown as Parameters<typeof callbacks.signIn>[0])

    expect(result).toBe('/signin?error=email_in_use')
    expect(users.createUserWithAccount).not.toHaveBeenCalled()
  })

  it('turns away an unverified Google email', async () => {
    const result = await callbacks.signIn({
      account: { provider: 'google' },
      profile: { sub: 's', email: 'buyer@example.com', email_verified: false },
    } as unknown as Parameters<typeof callbacks.signIn>[0])

    expect(result).toBe('/signin?error=google_unverified')
  })
})

describe('who is signed in', () => {
  const user = { id: 'u1', email: 'a@b.c', name: null, isAdmin: false, mfaEnabled: true }

  it('is nobody until the code is entered, when two-step sign-in is on', async () => {
    auth.mockResolvedValue({ userId: 'u1', mfaVerified: false })
    users.findUserById.mockResolvedValue(user)

    expect(await getSessionState()).toEqual({ user: null, needsCode: true })
  })

  it('is the user once verified', async () => {
    auth.mockResolvedValue({ userId: 'u1', mfaVerified: true })
    users.findUserById.mockResolvedValue(user)

    expect(await getSessionState()).toEqual({ user, needsCode: false })
  })

  it('is nobody if the account has been removed', async () => {
    auth.mockResolvedValue({ userId: 'gone' })
    users.findUserById.mockResolvedValue(null)

    expect(await getSessionState()).toEqual({ user: null, needsCode: false })
  })
})
