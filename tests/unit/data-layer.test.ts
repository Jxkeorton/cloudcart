import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getCategories, getProducts, getProductsForCheckout, getRelatedProducts } from '@/lib/db'

describe('data layer', () => {
  it('has unique ids and slugs, a known category and an image for every product', async () => {
    const [products, categories] = await Promise.all([getProducts(), getCategories()])

    expect(new Set(products.map((p) => p.id)).size).toBe(products.length)
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length)
    for (const product of products) {
      expect(categories.map((c) => c.slug)).toContain(product.categorySlug)
      expect(existsSync(join(process.cwd(), 'public', product.imageUrl))).toBe(true)
    }
  })

  it('filters by category', async () => {
    const products = await getProducts('clothing')
    expect(products.length).toBeGreaterThan(0)
    expect(products.every((p) => p.categorySlug === 'clothing')).toBe(true)
  })

  it('suggests related products without repeating the current one', async () => {
    const [first] = await getProducts()
    const related = await getRelatedProducts(first)

    expect(related).toHaveLength(4)
    expect(related.map((p) => p.id)).not.toContain(first.id)
    expect(related[0].categorySlug).toBe(first.categorySlug)
  })

  it('returns only the requested products for checkout', async () => {
    const found = await getProductsForCheckout(['p01', 'nope'])
    expect(found.map((p) => p.id)).toEqual(['p01'])
  })
})
