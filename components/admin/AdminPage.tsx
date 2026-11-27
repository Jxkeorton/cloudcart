import Link from 'next/link'
import Container from '@/components/Container'
import SectionHeading from '@/components/SectionHeading'
import { Button } from '@/components/ui/button'

const sections = [
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/payments', label: 'Payments' },
]

/** The shared heading and section links of the admin pages. */
export default function AdminPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Container className="py-10 md:py-14">
      <nav aria-label="Admin" className="mb-8 flex flex-wrap gap-2">
        {sections.map(({ href, label }) => (
          <Button key={href} asChild size="sm" variant="outline">
            <Link href={href}>{label}</Link>
          </Button>
        ))}
      </nav>
      <SectionHeading as="h1" eyebrow="Admin" title={title} className="mb-8" />
      {children}
    </Container>
  )
}
