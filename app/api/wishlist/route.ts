/**
 * Add (POST) or remove (DELETE) a wishlist item for the signed-in customer. The user always comes
 * from the session, never from the request, so nobody can change another person's list. The session
 * cookie is SameSite=Lax, so other websites cannot make these requests on a visitor's behalf.
 */
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { addToWishlist, removeFromWishlist } from '@/lib/db/wishlist'

const bodySchema = z.object({ productId: z.string().min(1).max(30) })

const reply = (body: object, status = 200) => NextResponse.json(body, { status })

async function handle(request: Request, change: (userId: string, productId: string) => Promise<unknown>) {
  const user = await getCurrentUser()
  if (!user) return reply({ error: 'Sign in to use your wishlist.' }, 401)

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return reply({ error: 'Invalid request.' }, 400)

  if ((await change(user.id, parsed.data.productId)) === false) {
    return reply({ error: 'That product no longer exists.' }, 404)
  }
  return reply({ ok: true })
}

export const POST = (request: Request) => handle(request, addToWishlist)
export const DELETE = (request: Request) => handle(request, removeFromWishlist)
