import type { MetadataRoute } from 'next'
import { getCategories, getProductSlugs } from '@/lib/db'
import { siteUrl } from '@/lib/site'

// Rendered per request so SITE_URL is read from the running server, not frozen at build time.
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, slugs] = await Promise.all([getCategories(), getProductSlugs()])
  const paths = [
    '',
    '/about',
    '/contact',
    '/privacy',
    ...categories.map((c) => `/category/${c.slug}`),
    ...slugs.map((slug) => `/product/${slug}`),
  ]

  return paths.map((path) => ({ url: `${siteUrl}${path}`, changeFrequency: 'weekly' as const }))
}
