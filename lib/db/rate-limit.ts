import { createHash } from 'node:crypto'
import { getDb } from './client'

// Only a hash is stored, so the table holds no email or IP addresses.
const hash = (key: string) => createHash('sha256').update(key).digest('hex')

/**
 * Records an attempt and says whether it is within the limit: at most `max` in the last
 * `windowSeconds`. The attempt is written first and counted second, so many requests arriving
 * together cannot all slip through.
 */
export async function allowAttempt(key: string, max: number, windowSeconds: number) {
  const db = getDb()
  const hashed = hash(key)
  const since = new Date(Date.now() - windowSeconds * 1000)

  await db.authAttempt.deleteMany({ where: { key: hashed, createdAt: { lt: since } } })
  await db.authAttempt.create({ data: { key: hashed } })
  return (await db.authAttempt.count({ where: { key: hashed, createdAt: { gte: since } } })) <= max
}

/** Forgets past attempts, e.g. after a successful sign-in. */
export function clearAttempts(key: string) {
  return getDb().authAttempt.deleteMany({ where: { key: hash(key) } })
}
