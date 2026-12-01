// @vitest-environment node
// Downloading and deleting your own data, with the database replaced.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getCurrentUser = vi.fn()
const requireUser = vi.fn()
const exportUserData = vi.fn()
const getDeletionChecks = vi.fn()
const otherAdminExists = vi.fn()
const deleteUserAccount = vi.fn()
const allowAttempt = vi.fn()
const clearAttempts = vi.fn()
const checkMfaCode = vi.fn()
const verifyPassword = vi.fn()
const signOut = vi.fn()

vi.mock('@/lib/auth/session', () => ({ getCurrentUser, requireUser }))
vi.mock('@/lib/db/account', () => ({ exportUserData, getDeletionChecks, otherAdminExists, deleteUserAccount }))
vi.mock('@/lib/db/rate-limit', () => ({ allowAttempt, clearAttempts }))
vi.mock('@/lib/auth/mfa', () => ({ checkMfaCode }))
vi.mock('@/lib/auth/password', () => ({ verifyPassword }))
vi.mock('@/auth', () => ({ signOut }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

const { GET } = await import('@/app/api/account/export/route')
const { deleteAccountAction } = await import('@/lib/account/actions')

beforeEach(() => {
  allowAttempt.mockResolvedValue(true)
  getCurrentUser.mockResolvedValue({ id: 'u1' })
  requireUser.mockResolvedValue({ id: 'u1', email: 'a@b.example' })
})
afterEach(() => vi.resetAllMocks())

describe('GET /api/account/export', () => {
  it('needs a signed-in user', async () => {
    getCurrentUser.mockResolvedValue(null)
    expect((await GET()).status).toBe(401)
    expect(exportUserData).not.toHaveBeenCalled()
  })

  it("exports only the signed-in user's data, as a private download", async () => {
    exportUserData.mockResolvedValue({ id: 'u1', email: 'a@b.example', orders: [] })
    const res = await GET()

    expect(exportUserData).toHaveBeenCalledWith('u1')
    expect(res.headers.get('content-disposition')).toContain('attachment')
    expect(res.headers.get('cache-control')).toContain('no-store')
    const body = await res.json()
    expect(body.email).toBe('a@b.example')
    expect(body).not.toHaveProperty('passwordHash')
    expect(body).not.toHaveProperty('mfaSecret')
  })

  it('is rate limited', async () => {
    allowAttempt.mockResolvedValue(false)
    expect((await GET()).status).toBe(429)
    expect(exportUserData).not.toHaveBeenCalled()
  })
})

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return data
}
const checks = (over = {}) => ({ email: 'a@b.example', isAdmin: false, mfaEnabled: false, passwordHash: 'hash', ...over })

describe('deleteAccountAction', () => {
  beforeEach(() => {
    getDeletionChecks.mockResolvedValue(checks())
    verifyPassword.mockResolvedValue(true)
    otherAdminExists.mockResolvedValue(true)
  })

  it('deletes the account and signs out when everything checks out', async () => {
    await deleteAccountAction({}, form({ email: ' A@B.example ', password: 'pw' }))

    expect(deleteUserAccount).toHaveBeenCalledWith('u1')
    expect(signOut).toHaveBeenCalled()
  })

  it('refuses a wrong confirmation email', async () => {
    const result = await deleteAccountAction({}, form({ email: 'other@b.example', password: 'pw' }))
    expect(result.error).toMatch(/email/i)
    expect(deleteUserAccount).not.toHaveBeenCalled()
  })

  it('refuses a wrong password', async () => {
    verifyPassword.mockResolvedValue(false)
    const result = await deleteAccountAction({}, form({ email: 'a@b.example', password: 'bad' }))
    expect(result.error).toMatch(/password/i)
    expect(deleteUserAccount).not.toHaveBeenCalled()
  })

  it('does not ask a Google-only account for a password', async () => {
    getDeletionChecks.mockResolvedValue(checks({ passwordHash: null }))
    await deleteAccountAction({}, form({ email: 'a@b.example' }))
    expect(verifyPassword).not.toHaveBeenCalled()
    expect(deleteUserAccount).toHaveBeenCalled()
  })

  it('needs a good two-step code when two-step sign-in is on', async () => {
    getDeletionChecks.mockResolvedValue(checks({ mfaEnabled: true }))
    checkMfaCode.mockResolvedValue('wrong')
    const result = await deleteAccountAction({}, form({ email: 'a@b.example', password: 'pw', code: '000000' }))
    expect(result.error).toMatch(/code/i)
    expect(deleteUserAccount).not.toHaveBeenCalled()
  })

  it('will not delete the only administrator', async () => {
    getDeletionChecks.mockResolvedValue(checks({ isAdmin: true }))
    otherAdminExists.mockResolvedValue(false)
    const result = await deleteAccountAction({}, form({ email: 'a@b.example', password: 'pw' }))
    expect(result.error).toMatch(/administrator/i)
    expect(deleteUserAccount).not.toHaveBeenCalled()
  })

  it('stops guessing', async () => {
    allowAttempt.mockResolvedValue(false)
    const result = await deleteAccountAction({}, form({ email: 'a@b.example', password: 'pw' }))
    expect(result.error).toMatch(/too many/i)
    expect(verifyPassword).not.toHaveBeenCalled()
  })
})
