/**
 * Account administration from the command line, against the database in DATABASE_URL.
 *   npm run user -- make-admin someone@example.com
 *   npm run user -- remove-admin someone@example.com
 *   npm run user -- reset-mfa someone@example.com     (for a lost phone, after checking identity)
 */
import { existsSync } from 'node:fs'
import { getDb } from '@/lib/db/client'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

const changes = {
  'make-admin': { isAdmin: true },
  'remove-admin': { isAdmin: false },
  'reset-mfa': { mfaEnabled: false, mfaSecret: null, mfaLastStep: null },
}

async function main() {
  const [command, email] = process.argv.slice(2)
  if (!(command in changes) || !email) {
    throw new Error(`Usage: npm run user -- <${Object.keys(changes).join('|')}> <email>`)
  }
  const db = getDb()
  try {
    const { count } = await db.user.updateMany({
      where: { email: email.toLowerCase() },
      data: changes[command as keyof typeof changes],
    })
    if (count === 0) throw new Error('No account has that email. Register on the site first.')
    console.log(`Done: ${command}`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
