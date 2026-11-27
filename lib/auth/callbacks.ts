/** What happens as someone signs in, and what is kept in their session token. */
import type { NextAuthConfig } from 'next-auth'
import { resolveGoogleUser } from './google'
import { checkMfaCode } from './mfa'
import { findUserIdByAccount } from '@/lib/db/users'

export const callbacks = {
  async signIn({ account, profile }) {
    if (account?.provider !== 'google') return true
    const result = await resolveGoogleUser(profile ?? {})
    // A returned address sends the visitor there instead of signing them in.
    return 'error' in result ? `/signin?error=${result.error}` : true
  },

  async jwt({ token, user, account, trigger, session }) {
    // `account` is only present at the moment of signing in.
    if (account) {
      const userId =
        account.provider === 'google'
          ? await findUserIdByAccount('google', account.providerAccountId)
          : user?.id
      if (!userId) return null
      token.userId = userId
      token.mfaVerified = false
    }

    // Anyone signed in can send an "update" with any data from their browser, so nothing in it is
    // trusted. The only thing it can do is offer a two-step code, which is checked here.
    if (trigger === 'update' && token.userId && typeof session?.mfaCode === 'string') {
      if ((await checkMfaCode(token.userId, session.mfaCode)) === 'ok') token.mfaVerified = true
    }
    return token
  },

  session({ session, token }) {
    if (token.userId) session.userId = token.userId
    session.mfaVerified = token.mfaVerified === true
    return session
  },
} satisfies NextAuthConfig['callbacks']
