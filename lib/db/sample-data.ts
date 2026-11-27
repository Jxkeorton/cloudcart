import type { Category, Product } from '@/lib/types'

/**
 * Temporary catalogue so the site can be built and deployed before the database exists.
 * Phase 2 replaces this with Azure SQL and reuses these rows as seed data.
 */
export const categories: Category[] = [
  { slug: 'electronics', name: 'Electronics' },
  { slug: 'homeware', name: 'Homeware' },
  { slug: 'clothing', name: 'Clothing' },
  { slug: 'accessories', name: 'Accessories' },
]

function product(
  id: string,
  slug: string,
  name: string,
  price: number,
  categorySlug: string,
  description: string,
  soldOut = false,
): Product {
  const categoryName = categories.find((c) => c.slug === categorySlug)!.name
  const imageUrl = `/images/products/${slug}.svg`
  return { id, slug, name, price, description, soldOut, categorySlug, categoryName, imageUrl }
}

export const products: Product[] = [
  product('p01', 'wireless-headphones', 'Wireless Headphones', 59.99, 'electronics', 'Over-ear Bluetooth headphones with 30 hours of battery life.'),
  product('p02', 'portable-speaker', 'Portable Speaker', 34.5, 'electronics', 'Compact water-resistant speaker for indoors and out.'),
  product('p03', 'usb-c-charger', 'USB-C Charger', 18, 'electronics', '45 W wall charger with two USB-C ports.'),
  product('p04', 'desk-lamp', 'Desk Lamp', 27.99, 'homeware', 'Dimmable LED lamp with an adjustable arm.'),
  product('p05', 'ceramic-mug', 'Ceramic Mug', 8.5, 'homeware', 'A 350 ml stoneware mug that is dishwasher safe.'),
  product('p06', 'throw-blanket', 'Throw Blanket', 32, 'homeware', 'Soft woven blanket, 130 by 170 cm.', true),
  product('p07', 'cotton-t-shirt', 'Cotton T-Shirt', 14.99, 'clothing', 'Heavyweight organic cotton T-shirt with a relaxed fit.'),
  product('p08', 'zip-hoodie', 'Zip Hoodie', 39.99, 'clothing', 'Brushed fleece hoodie with a full-length zip.'),
  product('p09', 'beanie-hat', 'Beanie Hat', 12, 'clothing', 'Ribbed knit beanie in one size.'),
  product('p10', 'everyday-backpack', 'Everyday Backpack', 45, 'accessories', '20 litre backpack with a padded laptop sleeve.'),
  product('p11', 'steel-water-bottle', 'Steel Water Bottle', 16.5, 'accessories', 'Insulated 750 ml bottle that keeps drinks cold all day.'),
  product('p12', 'leather-wallet', 'Leather Wallet', 22, 'accessories', 'Slim bifold wallet with room for eight cards.'),
]
