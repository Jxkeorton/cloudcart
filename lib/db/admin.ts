/** Queries only administrators use. The caller must check the user is an admin first. */
import { slugify } from '@/lib/product-input'
import { findProducts } from '.'
import { getDb } from './client'

export const getAdminProducts = () => findProducts()

export async function getProductById(id: string) {
  return (await findProducts({ where: { id } }))[0] ?? null
}

interface ProductDetails {
  name: string
  description: string
  pricePence: number
  categorySlug: string
}

export async function createProduct(data: ProductDetails & { imageUrl: string; stock: number }) {
  const db = getDb()
  const { categorySlug, stock, ...fields } = data

  const base = slugify(data.name)
  let slug = base
  for (let n = 2; await db.product.findUnique({ where: { slug }, select: { id: true } }); n++) {
    slug = `${base}-${n}`
  }

  return db.product.create({
    data: {
      ...fields,
      slug,
      category: { connect: { slug: categorySlug } },
      inventory: { create: { stock } },
    },
    select: { id: true, slug: true },
  })
}

/** The web address (slug) stays the same, so existing links keep working. */
export async function updateProduct(id: string, data: ProductDetails & { imageUrl?: string }) {
  const { categorySlug, ...fields } = data
  await getDb().product.update({
    where: { id },
    data: { ...fields, category: { connect: { slug: categorySlug } } },
  })
}

export async function setStock(productId: string, stock: number) {
  await getDb().inventory.upsert({
    where: { productId },
    create: { productId, stock },
    update: { stock },
  })
}

export function listOrders(limit = 100) {
  return getDb().order.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { items: { select: { nameSnapshot: true, quantity: true } } },
  })
}
