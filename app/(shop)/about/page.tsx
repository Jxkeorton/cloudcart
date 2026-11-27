import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import Container from '@/components/Container'
import SectionHeading from '@/components/SectionHeading'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'About',
  description: 'CloudCart is a demonstration online store built to show a scalable cloud deployment.',
}

export default function About() {
  return (
    <Container className="py-12 md:py-20">
      <SectionHeading as="h1" eyebrow="About us" title="What is CloudCart?" />

      <div className="mt-12 grid gap-10 md:grid-cols-2 md:gap-16">
        <div>
          <h2 className="font-display text-3xl font-extrabold tracking-wide uppercase italic text-ink-700">
            The project
          </h2>
          <p className="mt-3 text-lg leading-relaxed text-ink-700">
            CloudCart is a demonstration online store, built as university coursework on deploying a
            scalable e-commerce platform to the cloud.
          </p>
        </div>
        <div>
          <h2 className="font-display text-3xl font-extrabold tracking-wide uppercase italic text-ink-700">
            No real orders
          </h2>
          <p className="mt-3 text-lg leading-relaxed text-ink-700">
            The products are samples and payments run in Stripe test mode. No money is taken and
            nothing is shipped, so please don&apos;t enter real card details.
          </p>
        </div>
      </div>

      <Button asChild size="lg" className="mt-12">
        <Link href="/#products">
          Browse products
          <ArrowRight />
        </Link>
      </Button>
    </Container>
  )
}
