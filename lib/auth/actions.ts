'use server'
/**
 * Form handlers for signing in and account security. These run on the server. Next.js only accepts
 * them from pages on this site, which protects against cross-site request forgery.
 */
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { AuthError } from 'next-auth'
import { z } from 'zod'
import { signIn, signOut, unstable_update } from '@/auth'
import { emailSchema } from './credentials'
import { checkMfaCode, startEnrolment } from './mfa'
import { hashPassword } from './password'
import { clientIp } from './request-ip'
import { safeNext } from './safe-next'
import { getSessionState, requireUser } from './session'
import { allowAttempt } from '@/lib/db/rate-limit'
import { clearMfa, createUser, findUserById } from '@/lib/db/users'

export type FormState = { error?: string }

const TOO_MANY = 'Too many attempts. Wait a few minutes and try again.'
const WRONG_CODE = 'That code did not work. Wait for the next one and try again.'

// Every sign-in goes through the verify page, which passes people without two-step sign-in straight on.
const afterSignIn = (formData: FormData) =>
  `/signin/verify?next=${encodeURIComponent(safeNext(formData.get('next')))}`

async function signInWithPassword(email: string, password: string, redirectTo: string): Promise<FormState> {
  try {
    await signIn('credentials', { email, password, redirectTo })
    return {}
  } catch (error) {
    // A successful sign-in also "throws", to redirect. Only handle real sign-in failures.
    if (!(error instanceof AuthError)) throw error
    const limited = 'code' in error && error.code === 'rate_limited'
    return { error: limited ? TOO_MANY : 'Wrong email or password.' }
  }
}

export async function signInAction(_previous: FormState, formData: FormData): Promise<FormState> {
  return signInWithPassword(
    String(formData.get('email') ?? ''),
    String(formData.get('password') ?? ''),
    afterSignIn(formData),
  )
}

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(100, 'That name is too long.'),
  email: emailSchema,
  password: z
    .string()
    .min(10, 'Use at least 10 characters for your password.')
    .max(128, 'Use at most 128 characters for your password.'),
})

export async function registerAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { error: issue.path[0] === 'email' ? 'Enter a valid email address.' : issue.message }
  }
  const { name, email, password } = parsed.data

  if (!(await allowAttempt(`register:ip:${clientIp(await headers())}`, 20, 60 * 60))) {
    return { error: TOO_MANY }
  }

  const created = await createUser({ name, email, passwordHash: await hashPassword(password) })
  if (!created) return { error: 'An account with that email already exists. Sign in instead.' }

  return signInWithPassword(email, password, afterSignIn(formData))
}

export async function googleSignInAction(formData: FormData) {
  await signIn('google', { redirectTo: afterSignIn(formData) })
}

export async function signOutAction() {
  await signOut({ redirectTo: '/' })
}

/** Offers a code to the session (checked in the sign-in callbacks) and reports whether it worked. */
async function offerCode(formData: FormData) {
  const session = await unstable_update({ mfaCode: String(formData.get('code') ?? '') } as never)
  return session?.mfaVerified === true
}

/** The second step of signing in. */
export async function verifyCodeAction(_previous: FormState, formData: FormData): Promise<FormState> {
  if (!(await getSessionState()).needsCode) redirect('/signin')
  if (!(await offerCode(formData))) return { error: `${WRONG_CODE} After 5 tries, wait 5 minutes.` }
  redirect(safeNext(formData.get('next')))
}

export async function startMfaAction() {
  const user = await requireUser('/account/security')
  await startEnrolment(user.id)
  revalidatePath('/account/security')
}

export async function confirmMfaAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser('/account/security')
  await offerCode(formData)
  if (!(await findUserById(user.id))?.mfaEnabled) return { error: WRONG_CODE }
  redirect('/account/security')
}

/** Turning two-step sign-in off needs a current code, so an unattended browser is not enough. */
export async function disableMfaAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser('/account/security')
  const result = await checkMfaCode(user.id, String(formData.get('code') ?? ''))
  if (result !== 'ok') return { error: result === 'rate_limited' ? TOO_MANY : WRONG_CODE }
  await clearMfa(user.id)
  redirect('/account/security')
}
