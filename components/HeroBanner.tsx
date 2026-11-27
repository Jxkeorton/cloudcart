import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import Container from '@/components/Container'
import { Button } from '@/components/ui/button'

const rise = (delay: number) => ({ '--delay': `${delay}ms` }) as React.CSSProperties

export default function HeroBanner() {
  return (
    <section className="clip-slant-b bg-gradient-to-br from-ink-900 via-ink-800 to-brand-700 text-white">
      <Container className="pt-14 pb-24 md:pt-20 md:pb-28">
        <p
          className="animate-rise mb-4 font-display text-xl font-bold tracking-widest uppercase italic text-brand-200"
          style={rise(0)}
        >
          Everyday essentials
        </p>
        <h1
          className="animate-rise max-w-3xl font-display text-6xl leading-[0.9] font-extrabold tracking-tight uppercase italic sm:text-8xl"
          style={rise(100)}
        >
          Shop the cloud way
        </h1>
        <p className="animate-rise mt-6 max-w-md text-lg text-ink-50" style={rise(220)}>
          Electronics, homeware, clothing and accessories in one place.
        </p>
        <div className="animate-rise mt-8" style={rise(340)}>
          <Button asChild size="lg">
            <Link href="/#products">
              Browse products
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </Container>
    </section>
  )
}
