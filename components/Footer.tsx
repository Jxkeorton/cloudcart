import Link from 'next/link'
import Container from '@/components/Container'
import Logo from '@/components/Logo'
import type { Category } from '@/lib/types'

const info = [
  { href: '/account/orders', label: 'Your orders' },
  { href: '/wishlist', label: 'Wishlist' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/privacy', label: 'Privacy' },
]

const linkClass = 'py-1 text-ink-100 transition-colors hover:text-white'
const headingClass = 'mb-3 font-display text-lg font-bold tracking-widest uppercase italic text-brand-300'

export default function Footer({ categories }: { categories: Category[] }) {
  const shop = [
    { href: '/#products', label: 'All products' },
    ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name })),
  ]

  return (
    <footer className="bg-ink-900 text-white">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo light className="text-4xl" />
          <p className="mt-3 max-w-xs text-ink-100">A demonstration store running in the cloud.</p>
        </div>

        <nav aria-label="Shop">
          <h2 className={headingClass}>Shop</h2>
          <ul>
            {shop.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={linkClass}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Info">
          <h2 className={headingClass}>Info</h2>
          <ul>
            {info.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={linkClass}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
      <div className="border-t border-white/10">
        <Container className="py-5 text-sm text-ink-200">
          © {new Date().getFullYear()} CloudCart. Coursework demonstration.
        </Container>
      </div>
    </footer>
  )
}
