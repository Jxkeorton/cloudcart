// Generates the placeholder product images in public/images/products.
// Run with: node scripts/make-placeholders.mjs
import { mkdirSync, writeFileSync } from 'node:fs'

const colours = { electronics: '#1e3a8a', homeware: '#0f766e', clothing: '#7c2d12', accessories: '#4c1d95' }

const items = [
  ['wireless-headphones', 'Wireless Headphones', 'electronics'],
  ['portable-speaker', 'Portable Speaker', 'electronics'],
  ['usb-c-charger', 'USB-C Charger', 'electronics'],
  ['desk-lamp', 'Desk Lamp', 'homeware'],
  ['ceramic-mug', 'Ceramic Mug', 'homeware'],
  ['throw-blanket', 'Throw Blanket', 'homeware'],
  ['cotton-t-shirt', 'Cotton T-Shirt', 'clothing'],
  ['zip-hoodie', 'Zip Hoodie', 'clothing'],
  ['beanie-hat', 'Beanie Hat', 'clothing'],
  ['everyday-backpack', 'Everyday Backpack', 'accessories'],
  ['steel-water-bottle', 'Steel Water Bottle', 'accessories'],
  ['leather-wallet', 'Leather Wallet', 'accessories'],
]

const dir = new URL('../public/images/products/', import.meta.url)
mkdirSync(dir, { recursive: true })

for (const [slug, name, category] of items) {
  const lines = name.split(' ')
  const text = lines
    .map((word, i) => `<tspan x="400" y="${400 + (i - (lines.length - 1) / 2) * 90}">${word}</tspan>`)
    .join('')
  writeFileSync(
    new URL(`${slug}.svg`, dir),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <rect width="800" height="800" fill="${colours[category]}"/>
  <circle cx="400" cy="400" r="300" fill="#fff" opacity="0.08"/>
  <text fill="#fff" font-family="system-ui, sans-serif" font-size="68" font-weight="700" text-anchor="middle" dominant-baseline="middle">${text}</text>
</svg>
`,
  )
}
console.log(`Wrote ${items.length} images`)
