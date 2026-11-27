/** Sample catalogue loaded into the database by scripts/seed.ts. */
export const categories = [
  { id: 'electronics', slug: 'electronics', name: 'Electronics' },
  { id: 'homeware', slug: 'homeware', name: 'Homeware' },
  { id: 'clothing', slug: 'clothing', name: 'Clothing' },
  { id: 'accessories', slug: 'accessories', name: 'Accessories' },
]

function product(
  id: string,
  slug: string,
  name: string,
  pricePence: number,
  categoryId: string,
  stock: number,
  description: string,
) {
  const imageUrl = `/images/products/${slug}.svg`
  return { id, slug, name, pricePence, categoryId, stock, description, imageUrl }
}

// A spread of stock levels: plenty, nearly gone (the desk lamp) and sold out (the throw blanket).
export const products = [
  product('p01', 'wireless-headphones', 'Wireless Headphones', 5999, 'electronics', 25, 'Over-ear Bluetooth headphones with 30 hours of battery life.'),
  product('p02', 'portable-speaker', 'Portable Speaker', 3450, 'electronics', 18, 'Compact water-resistant speaker for indoors and out.'),
  product('p03', 'usb-c-charger', 'USB-C Charger', 1800, 'electronics', 60, '45 W wall charger with two USB-C ports.'),
  product('p04', 'desk-lamp', 'Desk Lamp', 2799, 'homeware', 3, 'Dimmable LED lamp with an adjustable arm.'),
  product('p05', 'ceramic-mug', 'Ceramic Mug', 850, 'homeware', 80, 'A 350 ml stoneware mug that is dishwasher safe.'),
  product('p06', 'throw-blanket', 'Throw Blanket', 3200, 'homeware', 0, 'Soft woven blanket, 130 by 170 cm.'),
  product('p07', 'cotton-t-shirt', 'Cotton T-Shirt', 1499, 'clothing', 45, 'Heavyweight organic cotton T-shirt with a relaxed fit.'),
  product('p08', 'zip-hoodie', 'Zip Hoodie', 3999, 'clothing', 20, 'Brushed fleece hoodie with a full-length zip.'),
  product('p09', 'beanie-hat', 'Beanie Hat', 1200, 'clothing', 35, 'Ribbed knit beanie in one size.'),
  product('p10', 'everyday-backpack', 'Everyday Backpack', 4500, 'accessories', 15, '20 litre backpack with a padded laptop sleeve.'),
  product('p11', 'steel-water-bottle', 'Steel Water Bottle', 1650, 'accessories', 40, 'Insulated 750 ml bottle that keeps drinks cold all day.'),
  product('p12', 'leather-wallet', 'Leather Wallet', 2200, 'accessories', 22, 'Slim bifold wallet with room for eight cards.'),
]
