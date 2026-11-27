import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

// Rendered per request so SITE_URL is read from the running server, not frozen at build time.
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/account/', '/admin/', '/wishlist', '/success'] },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
