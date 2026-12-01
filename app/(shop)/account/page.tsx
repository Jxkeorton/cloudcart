import type { Metadata } from 'next'
import Link from 'next/link'
import Container from '@/components/Container'
import SectionHeading from '@/components/SectionHeading'
import { Button } from '@/components/ui/button'
import { signOutAction } from '@/lib/auth/actions'
import { requireUser } from '@/lib/auth/session'

export const metadata: Metadata = { title: 'Your account', robots: { index: false } }

export default async function Account() {
  const user = await requireUser('/account')

  return (
    <Container className="py-12 md:py-16">
      <SectionHeading as="h1" title="Your account" className="mb-8">
        Signed in as {user.name ? `${user.name} (${user.email})` : user.email}
      </SectionHeading>

      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/account/orders">Your orders</Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/wishlist">Wishlist</Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/account/security">Security</Link>
        </Button>
        {user.isAdmin && (
          <Button asChild size="lg" variant="secondary">
            <Link href="/admin/products">Admin</Link>
          </Button>
        )}
        <Button asChild size="lg" variant="secondary">
          <Link href="/privacy">Privacy</Link>
        </Button>
        <form action={signOutAction}>
          <Button type="submit" size="lg" variant="outline">
            Sign out
          </Button>
        </form>
      </div>

      <section aria-labelledby="data-heading" className="mt-12 max-w-xl border-t pt-8">
        <h2 id="data-heading" className="mb-2 text-xl font-bold">
          Your data
        </h2>
        <p className="mb-4">
          You can download a copy of everything we hold about you, or delete your account.
        </p>
        <div className="flex flex-wrap gap-3">
          {/* A plain link: the browser downloads the file the server sends. */}
          <Button asChild variant="secondary">
            <a href="/api/account/export" download>
              Download my data
            </a>
          </Button>
          <Button asChild variant="outline">
            <Link href="/account/delete">Delete my account</Link>
          </Button>
        </div>
      </section>
    </Container>
  )
}
