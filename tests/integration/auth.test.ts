/** Accounts, rate limits and two-step sign-in against a real SQL Server. */
import { generate } from 'otplib'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { resolveGoogleUser } from '@/lib/auth/google'
import { checkMfaCode, getPendingEnrolment, startEnrolment } from '@/lib/auth/mfa'
import { getDb } from '@/lib/db/client'
import { allowAttempt, clearAttempts } from '@/lib/db/rate-limit'
import { clearMfa, createUser, findUserById } from '@/lib/db/users'
import { requireLocalDatabase } from './local-database'

requireLocalDatabase()
const db = getDb()
const run = `${Date.now()}`
const email = (name: string) => `${name}-${run}@itest-auth.example`
const cleanUp = () => db.user.deleteMany({ where: { email: { endsWith: '@itest-auth.example' } } })
const newUser = async (name: string) =>
  (await createUser({ email: email(name), name, passwordHash: 'not-used' }))!.id

/** The code an authenticator app would show, `stepsAhead` 30 second steps from now. */
const codeFor = (secret: string, stepsAhead = 0) =>
  generate({ secret, epoch: Math.floor(Date.now() / 1000) + stepsAhead * 30 })

beforeAll(cleanUp)
afterAll(async () => {
  await cleanUp()
  await db.$disconnect()
})

describe('accounts', () => {
  it('allows one account per email, even when registered at the same moment', async () => {
    const data = { email: email('twice'), name: 'A', passwordHash: 'x' }
    const results = await Promise.all([createUser(data), createUser(data), createUser(data)])

    expect(results.filter(Boolean)).toHaveLength(1)
    expect(await db.user.count({ where: { email: data.email } })).toBe(1)
  })
})

describe('rate limit', () => {
  it('lets no more than the maximum through when requests arrive together', async () => {
    const key = `itest:${run}:burst`
    const results = await Promise.all(Array.from({ length: 12 }, () => allowAttempt(key, 5, 60)))

    expect(results.filter(Boolean).length).toBeLessThanOrEqual(5)
    expect(await allowAttempt(key, 5, 60)).toBe(false)
  })

  it('allows exactly the maximum one after another, and again once cleared', async () => {
    const key = `itest:${run}:steady`
    for (let i = 0; i < 3; i++) expect(await allowAttempt(key, 3, 60)).toBe(true)
    expect(await allowAttempt(key, 3, 60)).toBe(false)

    await clearAttempts(key)
    expect(await allowAttempt(key, 3, 60)).toBe(true)
  })
})

describe('two-step sign-in', () => {
  it('stores the secret encrypted and switches on with a correct code', async () => {
    const id = await newUser('mfa')
    await startEnrolment(id)
    const { secret, uri } = (await getPendingEnrolment(id))!

    expect(uri).toContain('otpauth://totp/')
    expect((await db.user.findUniqueOrThrow({ where: { id } })).mfaSecret).not.toContain(secret)
    expect((await findUserById(id))?.mfaEnabled).toBe(false)

    expect(await checkMfaCode(id, await codeFor(secret))).toBe('ok')
    expect((await findUserById(id))?.mfaEnabled).toBe(true)
  })

  it('accepts each code only once', async () => {
    const id = await newUser('replay')
    await startEnrolment(id)
    const { secret } = (await getPendingEnrolment(id))!
    const code = await codeFor(secret)

    expect(await checkMfaCode(id, code)).toBe('ok')
    expect(await checkMfaCode(id, code)).toBe('wrong')
    expect(await checkMfaCode(id, await codeFor(secret, 1))).toBe('ok')
  })

  it('blocks guessing after five wrong codes, even for a correct one', async () => {
    const id = await newUser('guess')
    await startEnrolment(id)
    const { secret } = (await getPendingEnrolment(id))!

    for (let i = 0; i < 5; i++) expect(await checkMfaCode(id, 'abcdef')).toBe('wrong')
    expect(await checkMfaCode(id, await codeFor(secret))).toBe('rate_limited')
  })

  it('cannot replace the secret while switched on', async () => {
    const id = await newUser('locked')
    await startEnrolment(id)
    await checkMfaCode(id, await codeFor((await getPendingEnrolment(id))!.secret))
    const before = (await db.user.findUniqueOrThrow({ where: { id } })).mfaSecret

    await startEnrolment(id)
    expect((await db.user.findUniqueOrThrow({ where: { id } })).mfaSecret).toBe(before)

    await clearMfa(id)
    expect((await findUserById(id))?.mfaEnabled).toBe(false)
  })
})

describe('Google sign-in', () => {
  const profile = (name: string) => ({
    sub: `sub-${name}-${run}`,
    email: email(name).toUpperCase(),
    email_verified: true,
    name,
  })

  it('creates the account once and finds it again', async () => {
    const first = await resolveGoogleUser(profile('google'))
    const again = await resolveGoogleUser(profile('google'))

    expect(again).toEqual(first)
    expect(await db.user.count({ where: { email: email('google') } })).toBe(1)
  })

  it('will not take over a password account with the same email', async () => {
    await newUser('taken')

    expect(await resolveGoogleUser(profile('taken'))).toEqual({ error: 'email_in_use' })
  })
})
