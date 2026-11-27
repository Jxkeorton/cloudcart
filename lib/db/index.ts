/**
 * The data layer: the only place the app reads catalogue data from.
 * Pages and the checkout route import these functions and never write queries themselves.
 * Prisma turns each call into a parameterised SQL query, so user input is never pasted into SQL.
 * Nothing is cached here: every request sees the current price and stock.
 */
import type { Category, Product } from '@/lib/types'
import type { Prisma } from '@/lib/generated/prisma/client'
import { getDb } from './client'

// A product is always read together with its category and stock.
const include = { category: true, inventory: true } satisfies Prisma.ProductInclude
type ProductRow = Prisma.ProductGetPayload<{ include: typeof include }>

/** Converts a database row into the shape the app uses. */
function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    price: row.pricePence / 100,
    // A product with no inventory row cannot be sold.
    stock: row.inventory?.stock ?? 0,
    categorySlug: row.category.slug,
    categoryName: row.category.name,
    imageUrl: row.imageUrl,
  }
}

export async function findProducts(args: Omit<Prisma.ProductFindManyArgs, 'include' | 'select'> = {}) {
  const rows = await getDb().product.findMany({ orderBy: { name: 'asc' }, ...args, include })
  return rows.map(toProduct)
}

export function getProducts(categorySlug?: string): Promise<Product[]> {
  return findProducts(categorySlug ? { where: { category: { slug: categorySlug } } } : {})
}

export async function getProductSlugs(): Promise<string[]> {
  const rows = await getDb().product.findMany({ select: { slug: true } })
  return rows.map((row) => row.slug)
}

export async function getProduct(slug: string): Promise<Product | null> {
  const row = await getDb().product.findUnique({ where: { slug }, include })
  return row ? toProduct(row) : null
}

/** Other products to suggest on a product page, same category first. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const sameCategory = await findProducts({
    where: { id: { not: product.id }, category: { slug: product.categorySlug } },
    take: limit,
  })
  if (sameCategory.length === limit) return sameCategory

  const others = await findProducts({
    where: { category: { slug: { not: product.categorySlug } } },
    take: limit - sameCategory.length,
  })
  return [...sameCategory, ...others]
}

export function getCategories(): Promise<Category[]> {
  return getDb().category.findMany({ select: { slug: true, name: true }, orderBy: { name: 'asc' } })
}

export function getCategory(slug: string): Promise<Category | null> {
  return getDb().category.findUnique({ where: { slug }, select: { slug: true, name: true } })
}

/** Used by checkout: prices and stock must come from the database, never the browser. */
export function getProductsForCheckout(ids: string[]): Promise<Product[]> {
  return findProducts({ where: { id: { in: ids } } })
}
