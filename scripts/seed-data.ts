/** Sample catalogue loaded into the database by scripts/seed.ts. */
export const categories = [
  { id: 'hiking', slug: 'hiking', name: 'Hiking' },
  { id: 'camping', slug: 'camping', name: 'Camping' },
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

// A spread of stock levels: plenty, nearly gone (the camping lantern) and sold out (the sleeping bag).
export const products = [
  product('p01', 'hiking-backpack-30l', 'Hiking Backpack 30L', 5400, 'hiking', 25, '30 litre pack with a padded hip belt and a rain cover.'),
  product('p02', 'trekking-poles', 'Trekking Poles', 2999, 'hiking', 18, 'A pair of adjustable aluminium poles with cork grips.'),
  product('p03', 'steel-water-bottle', 'Steel Water Bottle', 1650, 'hiking', 60, 'Insulated 750 ml bottle that keeps drinks cold all day.'),
  product('p04', 'camping-lantern', 'Camping Lantern', 2299, 'camping', 3, 'Dimmable LED lantern with a hanging hook.'),
  product('p05', 'two-person-tent', 'Two-Person Tent', 8999, 'camping', 12, 'Waterproof dome tent with a porch for boots and bags.'),
  product('p06', 'sleeping-bag', 'Sleeping Bag', 4999, 'camping', 0, 'Three-season sleeping bag that packs into its own sack.'),
  product('p07', 'waterproof-jacket', 'Waterproof Jacket', 7499, 'clothing', 20, 'Breathable hooded jacket with taped seams.'),
  product('p08', 'fleece-pullover', 'Fleece Pullover', 3499, 'clothing', 30, 'Warm half-zip fleece for layering on cold days.'),
  product('p09', 'beanie-hat', 'Beanie Hat', 1200, 'clothing', 35, 'Ribbed knit beanie in one size.'),
  product('p10', 'compass', 'Compass', 1499, 'accessories', 40, 'Baseplate compass with a magnifier and map scales.'),
  product('p11', 'head-torch', 'Head Torch', 1800, 'accessories', 45, 'USB rechargeable head torch with three brightness levels.'),
  product('p12', 'camp-mug', 'Camp Mug', 850, 'accessories', 80, 'A 350 ml enamel mug that is light and hard-wearing.'),
]
