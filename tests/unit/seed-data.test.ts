// @vitest-environment node
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { categories, products } from '@/scripts/seed-data'

describe('seed data', () => {
  it('has unique ids and slugs, a known category, an image and sensible numbers', () => {
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length)
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length)

    for (const product of products) {
      expect(categories.map((c) => c.id)).toContain(product.categoryId)
      expect(existsSync(join(process.cwd(), 'public', product.imageUrl))).toBe(true)
      expect(Number.isInteger(product.pricePence) && product.pricePence > 0).toBe(true)
      expect(Number.isInteger(product.stock) && product.stock >= 0).toBe(true)
    }
  })
})
