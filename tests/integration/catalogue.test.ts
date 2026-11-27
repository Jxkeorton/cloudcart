/** Wishlist, admin product changes (real SQL Server) and image upload (local storage emulator). */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getProduct } from '@/lib/db'
import { createProduct, setStock, updateProduct } from '@/lib/db/admin'
import { getDb } from '@/lib/db/client'
import { createUser } from '@/lib/db/users'
import { addToWishlist, getWishlistIds, getWishlistProducts, removeFromWishlist } from '@/lib/db/wishlist'
import { storageConfigured, uploadProductImage } from '@/lib/storage'
import { requireLocalDatabase } from './local-database'

requireLocalDatabase()
const db = getDb()
const run = `${Date.now()}`
const name = `Itest Catalogue ${run}`
const details = { name, description: 'test', pricePence: 500, categorySlug: 'homeware' }

async function cleanUp() {
  await db.product.deleteMany({ where: { name: { startsWith: 'Itest Catalogue' } } })
  await db.user.deleteMany({ where: { email: { endsWith: '@itest-catalogue.example' } } })
}
beforeAll(cleanUp)
afterAll(async () => {
  await cleanUp()
  await db.$disconnect()
})

describe('admin products', () => {
  it('creates products with their own web address, even with the same name', async () => {
    const first = await createProduct({ ...details, imageUrl: '/images/placeholder.svg', stock: 4 })
    const second = await createProduct({ ...details, imageUrl: '/images/placeholder.svg', stock: 1 })

    expect(first.slug).toBe(`itest-catalogue-${run}`)
    expect(second.slug).toBe(`itest-catalogue-${run}-2`)
    expect(await getProduct(first.slug)).toMatchObject({ price: 5, stock: 4, categorySlug: 'homeware' })
  })

  it('shows stock and detail changes on the very next read', async () => {
    const { id, slug } = await createProduct({ ...details, name: `${name} edit`, imageUrl: '/a.svg', stock: 4 })

    await setStock(id, 0)
    expect((await getProduct(slug))?.stock).toBe(0)

    await updateProduct(id, { ...details, name: `${name} renamed`, pricePence: 750, categorySlug: 'clothing' })
    expect(await getProduct(slug)).toMatchObject({
      name: `${name} renamed`,
      price: 7.5,
      categorySlug: 'clothing',
      imageUrl: '/a.svg',
    })
  })

  it('cannot give a product negative stock', async () => {
    const { id } = await createProduct({ ...details, name: `${name} negative`, imageUrl: '/a.svg', stock: 1 })
    await expect(setStock(id, -1)).rejects.toThrow()
  })
})

describe('wishlist', () => {
  const user = async (label: string) =>
    (await createUser({ email: `${label}-${run}@itest-catalogue.example`, name: label, passwordHash: 'x' }))!.id

  it('keeps one entry per product however often it is saved', async () => {
    const me = await user('saver')
    const results = await Promise.all(Array.from({ length: 4 }, () => addToWishlist(me, 'p01')))

    expect(results).toEqual([true, true, true, true])
    expect(await getWishlistIds(me)).toEqual(['p01'])
  })

  it('belongs to one customer', async () => {
    const [mine, theirs] = [await user('mine'), await user('theirs')]
    await addToWishlist(mine, 'p02')
    await addToWishlist(theirs, 'p03')
    await removeFromWishlist(theirs, 'p02')

    expect((await getWishlistProducts(mine)).map((p) => p.id)).toEqual(['p02'])
  })

  it('removes, and ignores unknown products', async () => {
    const me = await user('remover')
    await addToWishlist(me, 'p01')
    await removeFromWishlist(me, 'p01')

    expect(await getWishlistIds(me)).toEqual([])
    expect(await addToWishlist(me, 'no-such-product')).toBe(false)
  })
})

// Only ever uploads to the emulator on this computer, never to a real storage account.
const emulator = storageConfigured() && process.env.AZURE_STORAGE_CONNECTION_STRING === 'UseDevelopmentStorage=true'

describe.skipIf(!emulator)('image upload', () => {
  it('stores the image so anyone can read it, with its type and caching', async () => {
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 7, 7, 7])
    const url = await uploadProductImage(bytes, { contentType: 'image/png', extension: 'png' })

    const res = await fetch(url)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('image/png')
    expect(res.headers.get('cache-control')).toContain('immutable')
    expect(Buffer.from(await res.arrayBuffer())).toEqual(bytes)
  })

  it('does not let visitors list the container', async () => {
    const url = await uploadProductImage(Buffer.from('x'), { contentType: 'image/png', extension: 'png' })
    const container = url.slice(0, url.lastIndexOf('/'))

    expect((await fetch(`${container}?restype=container&comp=list`)).ok).toBe(false)
  })
})
