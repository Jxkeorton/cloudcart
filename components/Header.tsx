'use client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Package } from 'lucide-react'
import Container from '@/components/Container'
import Logo from '@/components/Logo'
import CartButton from '@/components/CartButton'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import type { Category } from '@/lib/types'
import { cn } from '@/lib/utils'

export default function Header({ categories }: { categories: Category[] }) {
  const navLinks = [
    { href: '/', label: 'Home' },
    ...categories.map((c) => ({ href: `/category/${c.slug}`, label: c.name })),
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' },
  ]
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  // The current-page state is only computed on the client, because cached prerendered HTML may not
  // include it and React does not patch mismatched attributes during hydration.
  // false on the server and during hydration, true afterwards, so the markup always matches.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )

  // Close the mobile menu if the viewport grows past the breakpoint where it is replaced by the nav bar.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const close = (e: MediaQueryListEvent) => e.matches && setMenuOpen(false)
    mq.addEventListener('change', close)
    return () => mq.removeEventListener('change', close)
  }, [])

  const isActive = (href: string) =>
    hydrated && (href === '/' ? pathname === '/' : pathname.startsWith(href))

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <Container className="flex h-16 items-center justify-between gap-4 md:h-[72px]">
        <Link href="/" aria-label="CloudCart, home" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-6">
            {navLinks.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={cn(
                    'relative inline-block py-2 font-display text-xl font-bold tracking-wide uppercase italic text-ink-700 transition-colors hover:text-foreground',
                    // the lean: a skewed red underline draws in on hover and stays on the current page
                    'after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:-skew-x-[24deg] after:scale-x-0 after:bg-brand-500 after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current=page]:text-foreground aria-[current=page]:after:scale-x-100',
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <Button asChild variant="ghost" size="icon">
            <Link href="/account/orders" aria-label="Your orders">
              <Package className="size-6" />
            </Link>
          </Button>
          <CartButton />
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu className="size-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[85vw] max-w-sm">
              <SheetHeader>
                <SheetTitle className="font-display text-2xl font-extrabold tracking-wide uppercase italic">
                  Menu
                </SheetTitle>
                <SheetDescription className="sr-only">Site navigation</SheetDescription>
              </SheetHeader>
              <nav aria-label="Mobile" className="px-4">
                <ul className="divide-y divide-border">
                  {navLinks.map(({ href, label }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={() => setMenuOpen(false)}
                        aria-current={isActive(href) ? 'page' : undefined}
                        className="flex h-14 items-center font-display text-3xl font-extrabold tracking-wide uppercase italic text-ink-700 aria-[current=page]:text-brand-600"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  )
}
