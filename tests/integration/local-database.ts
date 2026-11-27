import { existsSync } from 'node:fs'

/**
 * Integration tests write and delete rows, so they refuse to touch anything but a database on this
 * machine. Call before the first query.
 */
export function requireLocalDatabase() {
  if (existsSync('.env.local')) process.loadEnvFile('.env.local')
  if (!/^sqlserver:\/\/(localhost|127\.0\.0\.1)[:;]/.test(process.env.DATABASE_URL ?? '')) {
    throw new Error('Integration tests only run against a local database (DATABASE_URL on localhost)')
  }
}
