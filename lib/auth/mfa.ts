/**
 * Two-step sign-in with an authenticator app (TOTP): the app and the server share a secret, and both
 * turn it plus the current time into a six digit code that changes every 30 seconds.
 */
import { generateSecret, generateURI, verify } from 'otplib'
import { decrypt, encrypt } from './encryption'
import { allowAttempt, clearAttempts } from '@/lib/db/rate-limit'
import { acceptMfaStep, getMfa, setPendingMfaSecret } from '@/lib/db/users'

const MAX_ATTEMPTS = 5
const WINDOW_SECONDS = 5 * 60

/** Creates the secret for a user who is setting two-step sign-in up. It is not on until confirmed. */
export async function startEnrolment(userId: string) {
  await setPendingMfaSecret(userId, encrypt(generateSecret()))
}

/** What to show on the set-up screen, or null if no set-up is in progress. */
export async function getPendingEnrolment(userId: string) {
  const user = await getMfa(userId)
  if (!user?.mfaSecret || user.mfaEnabled) return null
  const secret = decrypt(user.mfaSecret)
  return { secret, uri: generateURI({ issuer: 'CloudCart', label: user.email, secret }) }
}

export type CodeResult = 'ok' | 'wrong' | 'rate_limited'

/**
 * Checks a code. The first correct code after set-up switches two-step sign-in on.
 * Six digits could be guessed by trying them all, so attempts are limited.
 */
export async function checkMfaCode(userId: string, code: string): Promise<CodeResult> {
  const limitKey = `mfa:${userId}`
  if (!(await allowAttempt(limitKey, MAX_ATTEMPTS, WINDOW_SECONDS))) return 'rate_limited'

  const token = code.replace(/\s/g, '')
  const user = await getMfa(userId)
  if (!user?.mfaSecret || !/^\d{6}$/.test(token)) return 'wrong'

  // Allow 30 seconds either way for a phone clock that is slightly out.
  const result = await verify({ secret: decrypt(user.mfaSecret), token, epochTolerance: 30 })
  if (!result.valid || !('timeStep' in result)) return 'wrong'
  if (!(await acceptMfaStep(userId, result.timeStep))) return 'wrong'

  await clearAttempts(limitKey)
  return 'ok'
}
