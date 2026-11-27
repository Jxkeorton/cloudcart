// Settings for the Prisma command line (generating the client, applying migrations).
// The running app does not use this file: see lib/db/client.ts.
import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

// Prisma 7 does not read env files itself. On your machine the connection string is in .env.local.
if (existsSync('.env.local')) process.loadEnvFile('.env.local')

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx scripts/seed.ts' },
  // Left unset when there is no database, e.g. when CI only generates the client.
  datasource: { url: process.env.DATABASE_URL },
})
