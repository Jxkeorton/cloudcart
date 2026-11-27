import Container from '@/components/Container'
import HeroBanner from '@/components/HeroBanner'
import ProductGrid from '@/components/ProductGrid'
import SectionHeading from '@/components/SectionHeading'
import TrustStrip from '@/components/TrustStrip'
import { getProducts } from '@/lib/db'

export default async function Home() {
  const products = await getProducts()

  return (
    <>
      <HeroBanner />
      <TrustStrip />

      <section id="products" className="scroll-mt-24 py-14 md:py-20">
        <Container>
          <SectionHeading eyebrow="The catalogue" title="All products" className="mb-10" />
          <ProductGrid products={products} filters emptyMessage="No products are listed right now. Check back soon." />
        </Container>
      </section>
    </>
  )
}
