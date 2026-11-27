import { createUserWithAccount, findUserIdByAccount, findUserIdByEmail } from '@/lib/db/users'

export interface GoogleProfile {
  sub?: string | null
  email?: string | null
  email_verified?: boolean | null
  name?: string | null
}

/**
 * Finds or creates our user for a Google sign-in.
 * An existing password account with the same email is deliberately NOT joined to it: this app does
 * not verify email addresses at registration, so someone could register with another person's email
 * and wait for them to arrive through Google.
 */
export async function resolveGoogleUser(
  profile: GoogleProfile,
): Promise<{ userId: string } | { error: 'google_unverified' | 'email_in_use' }> {
  if (!profile.sub || !profile.email || !profile.email_verified) return { error: 'google_unverified' }

  // `sub` is Google's permanent id for the person. Their email address can change.
  const linked = await findUserIdByAccount('google', profile.sub)
  if (linked) return { userId: linked }

  const email = profile.email.toLowerCase()
  if (await findUserIdByEmail(email)) return { error: 'email_in_use' }

  const user = await createUserWithAccount({
    email,
    name: profile.name ?? null,
    provider: 'google',
    providerAccountId: profile.sub,
  })
  return { userId: user.id }
}
