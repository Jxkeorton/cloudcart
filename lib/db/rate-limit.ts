import { createHash } from 'node:crypto'
import { getDb } from './client'

// Rows this old are useless for every limit in the app (the longest window is 1 hour).
const STALE_SECONDS = 24 * 60 * 60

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
  // Keys that are never used again would otherwise stay for ever, so now and then clear every old row.
  if (Math.random() < 0.05) {
    await db.authAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - STALE_SECONDS * 1000) } } })
  }
  await db.authAttempt.create({ data: { key: hashed } })
  return (await db.authAttempt.count({ where: { key: hashed, createdAt: { gte: since } } })) <= max
}

/** Forgets past attempts, e.g. after a successful sign-in. */
export function clearAttempts(key: string) {
  return getDb().authAttempt.deleteMany({ where: { key: hash(key) } })
}
