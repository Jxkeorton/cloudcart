/**
 * Loads the sample catalogue. Run with: npm run db:seed
 * Safe to run again: it only adds rows that are missing, so it never resets stock or
 * overwrites changes made since the first run.
 */
import { existsSync } from 'node:fs'
import { getDb } from '@/lib/db/client'
import { categories, products } from './seed-data'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

async function main() {
  const db = getDb()
  try {
    for (const category of categories) {
      await db.category.upsert({ where: { id: category.id }, create: category, update: {} })
    }
    for (const { stock, ...product } of products) {
      await db.product.upsert({
        where: { id: product.id },
        create: { ...product, inventory: { create: { stock } } },
        update: {},
      })
    }
    console.log(`Seeded ${categories.length} categories and ${products.length} products.`)
  } finally {
    await db.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
