// @vitest-environment node
// The database is replaced with a fake, so these check how rows are queried and converted.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const product = { findMany: vi.fn(), findUnique: vi.fn() }
vi.mock('@/lib/db/client', () => ({ getDb: () => ({ product }) }))

const { getProduct, getProducts, getProductsForCheckout, getRelatedProducts } = await import('@/lib/db')

const row = (over: Record<string, unknown> = {}) => ({
  id: 'p04',
  slug: 'desk-lamp',
  name: 'Desk Lamp',
  description: 'A lamp.',
  pricePence: 2799,
  imageUrl: '/images/products/desk-lamp.svg',
  category: { id: 'homeware', slug: 'homeware', name: 'Homeware' },
  inventory: { stock: 3 },
  ...over,
})

beforeEach(() => vi.resetAllMocks())

describe('data layer', () => {
  it('converts a row: pence to pounds, with category and stock', async () => {
    product.findUnique.mockResolvedValue(row())

    expect(await getProduct('desk-lamp')).toEqual({
      id: 'p04',
      slug: 'desk-lamp',
      name: 'Desk Lamp',
      description: 'A lamp.',
      price: 27.99,
      stock: 3,
      categorySlug: 'homeware',
      categoryName: 'Homeware',
      imageUrl: '/images/products/desk-lamp.svg',
    })
  })

  it('treats a product with no inventory row as out of stock', async () => {
    product.findUnique.mockResolvedValue(row({ inventory: null }))
    expect((await getProduct('desk-lamp'))?.stock).toBe(0)
  })

  it('returns null for an unknown slug', async () => {
    product.findUnique.mockResolvedValue(null)
    expect(await getProduct('nope')).toBeNull()
  })

  it('filters by category and always reads stock with the product', async () => {
    product.findMany.mockResolvedValue([])
    await getProducts('clothing')

    expect(product.findMany.mock.calls[0][0]).toMatchObject({
      where: { category: { slug: 'clothing' } },
      include: { category: true, inventory: true },
    })
  })

  it('looks up only the requested ids for checkout', async () => {
    product.findMany.mockResolvedValue([row()])
    await getProductsForCheckout(['p04'])

    expect(product.findMany.mock.calls[0][0].where).toEqual({ id: { in: ['p04'] } })
  })

  it('tops up related products from other categories', async () => {
    product.findMany
      .mockResolvedValueOnce([row({ id: 'p05' })])
      .mockResolvedValueOnce([row({ id: 'p01' }), row({ id: 'p02' }), row({ id: 'p03' })])
    const current = { id: 'p04', categorySlug: 'homeware' } as Parameters<typeof getRelatedProducts>[0]

    const related = await getRelatedProducts(current)

    expect(related.map((p) => p.id)).toEqual(['p05', 'p01', 'p02', 'p03'])
    expect(product.findMany.mock.calls[1][0].take).toBe(3)
  })
})
