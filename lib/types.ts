export interface Category {
  slug: string
  name: string
}

export interface Product {
  id: string
  slug: string
  name: string
  description: string
  /** Price in pounds, e.g. 24.99. Converted to whole pence before it is sent to Stripe. */
  price: number
  /** Units available right now, read from the inventory table on each request. */
  stock: number
  categorySlug: string
  categoryName: string
  /** A path under /public for the placeholder images; a Blob Storage URL once images are uploaded. */
  imageUrl: string
}
