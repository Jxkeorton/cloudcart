// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const requireAdmin = vi.fn()
const admin = { createProduct: vi.fn(), updateProduct: vi.fn(), setStock: vi.fn() }
const setOrderStatus = vi.fn()
const storage = { storageConfigured: vi.fn(), uploadProductImage: vi.fn() }

vi.mock('@/lib/auth/session', () => ({ requireAdmin }))
vi.mock('@/lib/db/admin', () => admin)
vi.mock('@/lib/db/orders', () => ({ setOrderStatus }))
vi.mock('@/lib/storage', () => storage)
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

const { advanceOrderAction, saveProductAction, setStockAction } = await import('@/lib/admin/actions')

const form = (fields: Record<string, string | File>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return data
}
const product = { name: 'Lamp', description: 'A lamp.', price: '10', category: 'homeware', stock: '4' }
const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])], 'a.png')

beforeEach(() => {
  storage.storageConfigured.mockReturnValue(true)
  storage.uploadProductImage.mockResolvedValue('https://acct.blob.core.windows.net/product-images/x.png')
})
afterEach(() => vi.resetAllMocks())

describe('admin actions refuse anyone who is not an admin', () => {
  it.each([
    ['saveProductAction', () => saveProductAction({}, form(product))],
    ['setStockAction', () => setStockAction({}, form({ id: 'p1', stock: '1' }))],
    ['advanceOrderAction', () => advanceOrderAction(form({ id: 'o1', from: 'placed' }))],
  ])('%s', async (_name, call) => {
    requireAdmin.mockRejectedValue(new Error('not allowed'))

    await expect(call()).rejects.toThrow('not allowed')
    for (const write of [...Object.values(admin), setOrderStatus, storage.uploadProductImage]) {
      expect(write).not.toHaveBeenCalled()
    }
  })
})

describe('saving a product', () => {
  it('uploads the image and creates the product', async () => {
    await expect(saveProductAction({}, form({ ...product, image: png }))).rejects.toThrow('redirect:/admin/products')

    expect(admin.createProduct).toHaveBeenCalledWith({
      name: 'Lamp',
      description: 'A lamp.',
      pricePence: 1000,
      categorySlug: 'homeware',
      stock: 4,
      imageUrl: 'https://acct.blob.core.windows.net/product-images/x.png',
    })
  })

  it('keeps the current image and stock when editing without a new file', async () => {
    await expect(saveProductAction({}, form({ ...product, id: 'p1' }))).rejects.toThrow('redirect')

    expect(admin.updateProduct).toHaveBeenCalledWith('p1', expect.objectContaining({ imageUrl: undefined }))
    expect(admin.setStock).not.toHaveBeenCalled()
  })

  it.each([
    ['a file that is not an image', new File(['<svg/>'], 'a.png', { type: 'image/png' }), 'JPEG, PNG or WebP'],
    ['a file that is too large', new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'a.png'), '2 MB'],
  ])('refuses %s', async (_label, image, message) => {
    const result = await saveProductAction({}, form({ ...product, image }))

    expect(result.error).toContain(message)
    expect(storage.uploadProductImage).not.toHaveBeenCalled()
    expect(admin.createProduct).not.toHaveBeenCalled()
  })

  it('does not save the product if the upload fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    storage.uploadProductImage.mockRejectedValue(new Error('storage down'))

    expect((await saveProductAction({}, form({ ...product, image: png }))).error).toContain('could not be uploaded')
    expect(admin.createProduct).not.toHaveBeenCalled()
  })
})

describe('stock and orders', () => {
  it('saves a valid stock level', async () => {
    expect(await setStockAction({}, form({ id: 'p1', stock: '12' }))).toEqual({ saved: true })
    expect(admin.setStock).toHaveBeenCalledWith('p1', 12)
  })

  it('refuses negative stock', async () => {
    expect((await setStockAction({}, form({ id: 'p1', stock: '-2' }))).error).toBeDefined()
    expect(admin.setStock).not.toHaveBeenCalled()
  })

  it('moves an order only to the next step, whatever the form asks for', async () => {
    await advanceOrderAction(form({ id: 'o1', from: 'placed', to: 'delivered' }))
    expect(setOrderStatus).toHaveBeenCalledWith('o1', 'placed', 'packed')
  })

  it('does nothing to a delivered order', async () => {
    await advanceOrderAction(form({ id: 'o1', from: 'delivered' }))
    expect(setOrderStatus).not.toHaveBeenCalled()
  })
})
