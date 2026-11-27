/** Checks what an administrator types before it reaches the database. */
import { z } from 'zod'

/** Stripe will not take a payment smaller than 30p. */
const MIN_PENCE = 30

export const productSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(200, 'That name is too long.'),
  description: z.string().trim().min(1, 'Enter a description.').max(2000, 'That description is too long.'),
  price: z
    .string()
    .trim()
    .regex(/^\d{1,6}(\.\d{1,2})?$/, 'Enter a price in pounds, such as 12.50.')
    .transform((pounds) => Math.round(Number(pounds) * 100))
    .refine((pence) => pence >= MIN_PENCE, 'The price must be at least £0.30.'),
  category: z.string().min(1, 'Choose a category.').max(100),
})

export const stockSchema = z
  .string()
  .trim()
  .regex(/^\d{1,6}$/, 'Stock must be a whole number from 0 to 999999.')
  .transform(Number)

/** "Zip Hoodie (Blue)" becomes "zip-hoodie-blue", for the product's web address. */
export const slugify = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 100)
    .replace(/^-+|-+$/g, '') || 'product'
