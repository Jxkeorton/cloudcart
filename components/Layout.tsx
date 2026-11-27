import Header from '@/components/Header'
import Footer from '@/components/Footer'
import CartSheet from '@/components/CartSheet'
import WishlistProvider from '@/components/wishlist/WishlistProvider'
import Container from '@/components/Container'
import { getCurrentUser } from '@/lib/auth/session'
import { getCategories } from '@/lib/db'
import { getWishlistIds } from '@/lib/db/wishlist'

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [categories, user] = await Promise.all([getCategories(), getCurrentUser()])
  const savedIds = user ? await getWishlistIds(user.id) : []
  // Only what the menu needs is passed to the browser.
  const menuUser = user && { name: user.name ?? user.email, isAdmin: user.isAdmin }

  return (
    <WishlistProvider signedIn={Boolean(user)} savedIds={savedIds}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:shadow-lg"
      >
        Skip to content
      </a>
      <div className="bg-ink-900 py-2 text-center text-sm font-medium text-white">
        <Container>Demo store: payments run in test mode and nothing is shipped.</Container>
      </div>
      <Header categories={categories} user={menuUser} />
      <main id="main">{children}</main>
      <Footer categories={categories} />
      <CartSheet />
    </WishlistProvider>
  )
}
