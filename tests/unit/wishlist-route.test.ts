// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getCurrentUser = vi.fn()
const addToWishlist = vi.fn()
const removeFromWishlist = vi.fn()
vi.mock('@/lib/auth/session', () => ({ getCurrentUser }))
vi.mock('@/lib/db/wishlist', () => ({ addToWishlist, removeFromWishlist }))

const { POST, DELETE } = await import('@/app/api/wishlist/route')

const request = (method: string, body: unknown) =>
  new Request('https://shop.example/api/wishlist', {
    method,
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

beforeEach(() => {
  getCurrentUser.mockResolvedValue({ id: 'u1' })
  addToWishlist.mockResolvedValue(true)
})
afterEach(() => vi.resetAllMocks())

describe('/api/wishlist', () => {
  it.each([
    ['POST', POST],
    ['DELETE', DELETE],
  ])('%s needs a signed-in user', async (method, handler) => {
    getCurrentUser.mockResolvedValue(null)

    expect((await handler(request(method, { productId: 'p1' }))).status).toBe(401)
    expect(addToWishlist).not.toHaveBeenCalled()
    expect(removeFromWishlist).not.toHaveBeenCalled()
  })

  it('saves for the signed-in user, ignoring any user sent in the request', async () => {
    const res = await POST(request('POST', { productId: 'p1', userId: 'someone-else' }))

    expect(res.status).toBe(200)
    expect(addToWishlist).toHaveBeenCalledWith('u1', 'p1')
  })

  it('removes', async () => {
    expect((await DELETE(request('DELETE', { productId: 'p1' }))).status).toBe(200)
    expect(removeFromWishlist).toHaveBeenCalledWith('u1', 'p1')
  })

  it.each(['not json', {}, { productId: '' }, { productId: 5 }, { productId: 'x'.repeat(31) }])(
    'rejects %j',
    async (body) => {
      expect((await POST(request('POST', body))).status).toBe(400)
      expect(addToWishlist).not.toHaveBeenCalled()
    },
  )

  it('says when the product does not exist', async () => {
    addToWishlist.mockResolvedValue(false)
    expect((await POST(request('POST', { productId: 'gone' }))).status).toBe(404)
  })
})
