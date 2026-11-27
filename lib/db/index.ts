/**
 * The data layer: the only place the app reads catalogue data from.
 * Pages and the checkout route import these functions and never care where the rows come from,
 * so Phase 2 can swap the sample data for Azure SQL queries without changing them.
 */
import type { Category, Product } from '@/lib/types'
import { categories, products } from './sample-data'

export async function getProducts(categorySlug?: string): Promise<Product[]> {
  return categorySlug ? products.filter((p) => p.categorySlug === categorySlug) : products
}

export async function getProductSlugs(): Promise<string[]> {
  return products.map((p) => p.slug)
}

export async function getProduct(slug: string): Promise<Product | null> {
  return products.find((p) => p.slug === slug) ?? null
}

/** Other products to suggest on a product page, same category first. */
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const others = products.filter((p) => p.id !== product.id)
  const sameCategory = others.filter((p) => p.categorySlug === product.categorySlug)
  const rest = others.filter((p) => p.categorySlug !== product.categorySlug)
  return [...sameCategory, ...rest].slice(0, limit)
}

export async function getCategories(): Promise<Category[]> {
  return categories
}

export async function getCategory(slug: string): Promise<Category | null> {
  return categories.find((c) => c.slug === slug) ?? null
}

/** Used by checkout: prices and availability must come from the server, never the browser. */
export async function getProductsForCheckout(ids: string[]): Promise<Product[]> {
  return products.filter((p) => ids.includes(p.id))
}
