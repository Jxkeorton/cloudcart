import type { Metadata } from 'next'
import Link from 'next/link'
import Container from '@/components/Container'
import ProductGrid from '@/components/ProductGrid'
import SectionHeading from '@/components/SectionHeading'
import { requireUser } from '@/lib/auth/session'
import { getWishlistProducts } from '@/lib/db/wishlist'

export const metadata: Metadata = { title: 'Wishlist', robots: { index: false } }

export default async function Wishlist() {
  const user = await requireUser('/wishlist')
  const products = await getWishlistProducts(user.id)

  return (
    <Container className="py-12 md:py-16">
      <SectionHeading as="h1" title="Your wishlist" className="mb-10" />
      <ProductGrid
        products={products}
        cardHeadingLevel="h2"
        emptyMessage={
          <>
            Nothing saved yet. Press the heart on a product to keep it here.{' '}
            <Link href="/#products" className="font-semibold text-brand-600 underline underline-offset-4">
              Browse products
            </Link>
          </>
        }
      />
    </Container>
  )
}
