import { describe, expect, it } from 'vitest'
import { detectImageType } from '@/lib/image-upload'
import { nextStatus } from '@/lib/order-status'
import { productSchema, slugify, stockSchema } from '@/lib/product-input'

const valid = { name: ' Desk Lamp ', description: 'A lamp.', price: '19.99', category: 'homeware' }

describe('product form', () => {
  it('trims text and stores the price as whole pence', () => {
    expect(productSchema.parse(valid)).toMatchObject({ name: 'Desk Lamp', price: 1999 })
    expect(productSchema.parse({ ...valid, price: '8.5' }).price).toBe(850)
  })

  it.each(['', '-1', '0', '0.29', '1,000', '12.999', '1e3', 'free'])('rejects the price "%s"', (price) => {
    expect(productSchema.safeParse({ ...valid, price }).success).toBe(false)
  })

  it('needs a name, description and category', () => {
    for (const field of ['name', 'description', 'category']) {
      expect(productSchema.safeParse({ ...valid, [field]: '' }).success).toBe(false)
    }
  })

  it.each(['', '-1', '1.5', 'many', '1000000'])('rejects the stock "%s"', (stock) => {
    expect(stockSchema.safeParse(stock).success).toBe(false)
  })

  it('accepts zero stock', () => expect(stockSchema.parse('0')).toBe(0))

  it('makes safe web addresses from names', () => {
    expect(slugify('Zip Hoodie (Blue)!')).toBe('zip-hoodie-blue')
    expect(slugify('Café Crème')).toBe('cafe-creme')
    expect(slugify('../../etc')).toBe('etc')
    expect(slugify('***')).toBe('product')
  })
})

describe('image type', () => {
  const bytes = (...values: (number | string)[]) =>
    Buffer.concat(values.map((v) => (typeof v === 'string' ? Buffer.from(v) : Buffer.from([v]))))

  it('recognises JPEG, PNG and WebP from their first bytes', () => {
    expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))?.extension).toBe('jpg')
    expect(detectImageType(bytes(0x89, 'PNG', 0x0d, 0x0a, 0x1a, 0x0a))?.extension).toBe('png')
    expect(detectImageType(bytes('RIFF', 'size', 'WEBP'))?.extension).toBe('webp')
  })

  it.each(['<svg xmlns="x"><script/></svg>', 'GIF89a', '<!doctype html>', 'RIFF1234WAVE', ''])(
    'refuses "%s"',
    (content) => {
      expect(detectImageType(Buffer.from(content))).toBeNull()
    },
  )
})

describe('nextStatus', () => {
  it.each([
    ['placed', 'packed'],
    ['packed', 'shipped'],
    ['shipped', 'delivered'],
    ['review', 'placed'],
    ['delivered', null],
    ['nonsense', null],
  ])('after %s comes %s', (from, to) => expect(nextStatus(from)).toBe(to))
})
