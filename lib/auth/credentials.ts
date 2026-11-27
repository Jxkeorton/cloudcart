import { CredentialsSignin } from 'next-auth'
import { z } from 'zod'
import { verifyPassword } from './password'
import { allowAttempt, clearAttempts } from '@/lib/db/rate-limit'
import { findUserForSignIn } from '@/lib/db/users'

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(320))
const signInSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) })

export class TooManyAttempts extends CredentialsSignin {
  code = 'rate_limited'
}

const FIFTEEN_MINUTES = 15 * 60

/** Email and password sign-in. Returns the user, or null if the details are wrong. */
export async function authorizeCredentials(input: unknown, ip: string) {
  const parsed = signInSchema.safeParse(input)
  if (!parsed.success) return null
  const { email, password } = parsed.data

  // Limit by account (guessing one person's password) and by address (trying many accounts).
  const emailKey = `signin:email:${email}`
  const allowed =
    (await allowAttempt(`signin:ip:${ip}`, 50, FIFTEEN_MINUTES)) &&
    (await allowAttempt(emailKey, 10, FIFTEEN_MINUTES))
  if (!allowed) throw new TooManyAttempts()

  const user = await findUserForSignIn(email)
  if (!(await verifyPassword(user?.passwordHash, password)) || !user) return null

  await clearAttempts(emailKey)
  return { id: user.id, email: user.email, name: user.name }
}
