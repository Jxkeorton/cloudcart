/**
 * Who is making this request. Every protected page and action asks here, and the user is read from
 * the database each time, so removing admin rights or an account takes effect immediately.
 */
import { cache } from 'react'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/auth'
import { findUserById, type CurrentUser } from '@/lib/db/users'

type SessionState = { user: CurrentUser | null; needsCode: boolean }

// `cache` means one lookup per request, however many components ask.
export const getSessionState = cache(async (): Promise<SessionState> => {
  const session = await auth()
  const user = session?.userId ? await findUserById(session.userId) : null
  if (!user) return { user: null, needsCode: false }

  // With two-step sign-in on, a session counts for nothing until a code has been entered.
  if (user.mfaEnabled && !session?.mfaVerified) return { user: null, needsCode: true }
  return { user, needsCode: false }
})

/** The signed-in user, or null. */
export const getCurrentUser = async () => (await getSessionState()).user

/** For private pages: returns the user, or sends the visitor to sign in and back again. */
export async function requireUser(path: string) {
  const { user, needsCode } = await getSessionState()
  if (user) return user
  const page = needsCode ? '/signin/verify' : '/signin'
  redirect(`${page}?next=${encodeURIComponent(path)}`)
}

/** For admin pages. Anyone else is told the page does not exist. */
export async function requireAdmin(path: string) {
  const user = await requireUser(path)
  if (!user.isAdmin) notFound()
  return user
}
