/** Each customer's saved products. */
import { findProducts } from '.'
import { getDb } from './client'

export async function getWishlistIds(userId: string) {
  const rows = await getDb().wishlistItem.findMany({ where: { userId }, select: { productId: true } })
  return rows.map((row) => row.productId)
}

export function getWishlistProducts(userId: string) {
  return findProducts({ where: { wishlistItems: { some: { userId } } } })
}

/** Safe to repeat: saving something twice leaves one entry. Returns false for an unknown product. */
export async function addToWishlist(userId: string, productId: string) {
  const db = getDb()
  if (!(await db.product.findUnique({ where: { id: productId }, select: { id: true } }))) return false

  const key = { userId_productId: { userId, productId } }
  try {
    await db.wishlistItem.upsert({ where: key, create: { userId, productId }, update: {} })
  } catch (error) {
    // Two saves at once: the database key allows only one, which is the result wanted anyway.
    if (!(await db.wishlistItem.findUnique({ where: key }))) throw error
  }
  return true
}

export async function removeFromWishlist(userId: string, productId: string) {
  await getDb().wishlistItem.deleteMany({ where: { userId, productId } })
}
