'use server'
/** Deleting your own account. Like every server action it checks who is asking before doing anything. */
import { redirect } from 'next/navigation'
import { signOut } from '@/auth'
import { verifyPassword } from '@/lib/auth/password'
import { checkMfaCode } from '@/lib/auth/mfa'
import { requireUser } from '@/lib/auth/session'
import { deleteUserAccount, getDeletionChecks, otherAdminExists } from '@/lib/db/account'
import { allowAttempt, clearAttempts } from '@/lib/db/rate-limit'

export type DeleteState = { error?: string }

const TOO_MANY = 'Too many attempts. Wait a few minutes and try again.'

/**
 * Permanently deletes the signed-in account. It is hard to do by accident or from an unattended
 * browser: the person must retype their email address, and give their password (if they have one)
 * and a current two-step code (if it is on).
 */
export async function deleteAccountAction(_previous: DeleteState, formData: FormData): Promise<DeleteState> {
  const user = await requireUser('/account/delete')

  // Password guesses are limited per account, the same as at sign-in.
  const key = `delete:${user.id}`
  if (!(await allowAttempt(key, 10, 15 * 60))) return { error: TOO_MANY }

  const checks = await getDeletionChecks(user.id)
  if (!checks) redirect('/')

  const typedEmail = String(formData.get('email') ?? '').trim().toLowerCase()
  if (typedEmail !== checks.email.toLowerCase()) return { error: 'Type your email address exactly to confirm.' }

  if (checks.passwordHash) {
    const password = String(formData.get('password') ?? '')
    if (!(await verifyPassword(checks.passwordHash, password))) return { error: 'That password is not right.' }
  }

  if (checks.mfaEnabled) {
    const result = await checkMfaCode(user.id, String(formData.get('code') ?? ''))
    if (result !== 'ok') {
      return { error: result === 'rate_limited' ? TOO_MANY : 'That code did not work. Wait for the next one and try again.' }
    }
  }

  // Without this guard the shop could be left with nobody able to manage it.
  if (checks.isAdmin && !(await otherAdminExists(user.id))) {
    return { error: 'You are the only administrator. Make someone else an administrator first.' }
  }

  await deleteUserAccount(user.id)
  await clearAttempts(key)
  // Ends the session cookie too. (An old cookie would be useless anyway: the user no longer exists.)
  await signOut({ redirectTo: '/?account=deleted' })
  return {}
}
