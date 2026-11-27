import { PrismaMssql } from '@prisma/adapter-mssql'
import { PrismaClient } from '@/lib/generated/prisma/client'

// One client (and so one connection pool) per running instance. Kept on globalThis so that
// reloading code in development does not open a new pool every time.
const globalForDb = globalThis as unknown as { db?: PrismaClient }

/**
 * The database connection, created on first use so the app can be built without a database.
 * DATABASE_URL is an App Setting on Azure (later a Key Vault reference) and never appears in code.
 */
export function getDb() {
  if (!globalForDb.db) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL is not set')
    globalForDb.db = new PrismaClient({ adapter: new PrismaMssql(url) })
  }
  return globalForDb.db
}
