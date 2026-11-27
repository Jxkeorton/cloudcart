/**
 * Sign-in is handled by Auth.js. The session is a signed, encrypted cookie (a JWT), so any instance
 * of the app can read it and no session has to be shared between instances.
 */
import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import { callbacks } from '@/lib/auth/callbacks'
import { authorizeCredentials } from '@/lib/auth/credentials'
import { clientIp } from '@/lib/auth/request-ip'

/** Google sign-in is offered only once its client id and secret are configured. */
export const googleEnabled = () => Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET)

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth(() => ({
  // Required behind Azure's front end, which passes the public host name on to the app.
  trustHost: true,
  session: { strategy: 'jwt', maxAge: 60 * 60 * 8 },
  pages: { signIn: '/signin', error: '/signin' },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: (input, request) => authorizeCredentials(input, clientIp(request.headers)),
    }),
    // Reads AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET.
    ...(googleEnabled() ? [Google] : []),
  ],
  callbacks,
}))
