/** Reading and writing user accounts. */
import { getDb } from './client'

// What the rest of the app may see about a user: never the password hash or the two-step secret.
const publicFields = { id: true, email: true, name: true, isAdmin: true, mfaEnabled: true } as const

export type CurrentUser = {
  id: string
  email: string
  name: string | null
  isAdmin: boolean
  mfaEnabled: boolean
}

export function findUserById(id: string): Promise<CurrentUser | null> {
  return getDb().user.findUnique({ where: { id }, select: publicFields })
}

/** For checking a password at sign-in. */
export function findUserForSignIn(email: string) {
  return getDb().user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, passwordHash: true },
  })
}

/** Creates a password account. Returns null if the email is already registered. */
export async function createUser(data: { email: string; name: string; passwordHash: string }) {
  const db = getDb()
  const taken = () => db.user.findUnique({ where: { email: data.email }, select: { id: true } })
  if (await taken()) return null
  try {
    return await db.user.create({ data, select: { id: true } })
  } catch (error) {
    // Two registrations at once: the unique email lets only one succeed.
    if (await taken()) return null
    throw error
  }
}

export async function findUserIdByAccount(provider: string, providerAccountId: string) {
  const account = await getDb().account.findUnique({
    where: { provider_providerAccountId: { provider, providerAccountId } },
    select: { userId: true },
  })
  return account?.userId ?? null
}

export function findUserIdByEmail(email: string) {
  return getDb().user.findUnique({ where: { email }, select: { id: true } })
}

/** A new user who signs in through an external provider, so has no password. */
export function createUserWithAccount(data: {
  email: string
  name: string | null
  provider: string
  providerAccountId: string
}) {
  const { provider, providerAccountId, ...user } = data
  return getDb().user.create({
    data: { ...user, accounts: { create: { provider, providerAccountId } } },
    select: { id: true },
  })
}

export function getMfa(userId: string) {
  return getDb().user.findUnique({
    where: { id: userId },
    select: { email: true, mfaSecret: true, mfaEnabled: true },
  })
}

/** Stores a new secret that is not yet switched on. Does nothing if two-step sign-in is already on. */
export function setPendingMfaSecret(userId: string, encryptedSecret: string) {
  return getDb().user.updateMany({
    where: { id: userId, mfaEnabled: false },
    data: { mfaSecret: encryptedSecret, mfaLastStep: null },
  })
}

/**
 * Records that a code was used and switches two-step sign-in on. Returns false if this code (or a
 * later one) has already been used. The check and the write happen in one statement.
 */
export async function acceptMfaStep(userId: string, timeStep: number) {
  const { count } = await getDb().user.updateMany({
    where: { id: userId, OR: [{ mfaLastStep: null }, { mfaLastStep: { lt: timeStep } }] },
    data: { mfaLastStep: timeStep, mfaEnabled: true },
  })
  return count === 1
}

export function clearMfa(userId: string) {
  return getDb().user.update({
    where: { id: userId },
    data: { mfaEnabled: false, mfaSecret: null, mfaLastStep: null },
  })
}
