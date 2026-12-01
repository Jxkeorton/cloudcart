/**
 * Everything the app holds about one person: gathering it for a download (the right of access) and
 * erasing it (the right to erasure). Like the rest of lib/db, this is the only place with these queries.
 */
import { getDb } from './client'

/**
 * A copy of a person's data. It never includes the password hash or the two-step secret: those are
 * security material rather than information about the person, and a copy that leaked would be a risk.
 */
export async function exportUserData(userId: string) {
  const db = getDb()
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      isAdmin: true,
      mfaEnabled: true,
      createdAt: true,
      accounts: { select: { provider: true } },
      wishlistItems: {
        orderBy: { createdAt: 'asc' },
        select: { createdAt: true, product: { select: { name: true, slug: true } } },
      },
      orders: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          status: true,
          totalPence: true,
          email: true,
          shippingName: true,
          shippingLine1: true,
          shippingLine2: true,
          shippingCity: true,
          shippingPostcode: true,
          shippingCountry: true,
          createdAt: true,
          items: { select: { nameSnapshot: true, unitPricePence: true, quantity: true } },
          statusHistory: { orderBy: { changedAt: 'asc' }, select: { status: true, changedAt: true } },
          payments: { select: { provider: true, method: true, amountPence: true, status: true, createdAt: true } },
        },
      },
    },
  })
  return user
}


/** Whether this person signs in with a password, and whether two-step sign-in is on. */
export function getDeletionChecks(userId: string) {
  return getDb().user.findUnique({
    where: { id: userId },
    select: { email: true, isAdmin: true, mfaEnabled: true, passwordHash: true },
  })
}

/** True if somebody other than this person is an administrator. */
export async function otherAdminExists(userId: string) {
  return (await getDb().user.count({ where: { isAdmin: true, id: { not: userId } } })) > 0
}

/**
 * Erases the account in one transaction. The person's sign-in links and wishlist are deleted.
 * Their orders are kept, because shops must keep sales records for tax, but stripped of everything
 * that identifies them: name, email, address and the link to the account. What remains is what was
 * bought, when and for how much.
 */
export function deleteUserAccount(userId: string) {
  return getDb().$transaction(async (tx) => {
    await tx.order.updateMany({
      where: { userId },
      data: {
        userId: null,
        email: null,
        shippingName: null,
        shippingLine1: null,
        shippingLine2: null,
        shippingCity: null,
        shippingPostcode: null,
        shippingCountry: null,
      },
    })
    // Accounts and wishlist items go with the user (cascade). Rate-limit rows hold only hashes.
    await tx.user.delete({ where: { id: userId } })
  })
}
