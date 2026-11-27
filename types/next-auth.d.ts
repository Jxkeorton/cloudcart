// Adds this app's own fields to the Auth.js session and token types.
import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    userId?: string
    mfaVerified?: boolean
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId?: string
    mfaVerified?: boolean
  }
}
