/**
 * Downloads everything held about the signed-in person as a JSON file (the right of access).
 * The user always comes from the session, never from the request.
 */
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { exportUserData } from '@/lib/db/account'
import { allowAttempt } from '@/lib/db/rate-limit'

export const dynamic = 'force-dynamic'

const reply = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return reply('Sign in to download your data.', 401)

  // A copy involves several tables, so cap how often one account can ask.
  if (!(await allowAttempt(`export:${user.id}`, 10, 60 * 60))) return reply('Too many requests. Try later.', 429)

  const data = await exportUserData(user.id)
  if (!data) return reply('Account not found.', 404)

  const body = JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2)
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="cloudcart-my-data.json"',
      // Personal data: never keep a copy in a shared cache.
      'Cache-Control': 'private, no-store',
    },
  })
}
