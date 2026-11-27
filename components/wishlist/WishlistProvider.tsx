'use client'
import { createContext, useContext, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'

interface Wishlist {
  isSaved: (productId: string) => boolean
  toggle: (productId: string, name: string) => Promise<void>
}

const WishlistContext = createContext<Wishlist | null>(null)

export function useWishlist() {
  const wishlist = useContext(WishlistContext)
  if (!wishlist) throw new Error('useWishlist needs a WishlistProvider')
  return wishlist
}

/** Shares the saved products with every heart button on the page. */
export default function WishlistProvider({
  signedIn,
  savedIds,
  children,
}: {
  signedIn: boolean
  savedIds: string[]
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [saved, setSaved] = useState(() => new Set(savedIds))

  // When the server sends a different list (after a refresh or signing in or out), use it.
  const serverList = savedIds.join()
  const [shownList, setShownList] = useState(serverList)
  if (serverList !== shownList) {
    setShownList(serverList)
    setSaved(new Set(savedIds))
  }

  const mark = (productId: string, on: boolean) =>
    setSaved((current) => {
      const next = new Set(current)
      if (on) next.add(productId)
      else next.delete(productId)
      return next
    })

  const toggle = async (productId: string, name: string) => {
    if (!signedIn) {
      toast('Sign in to save items to your wishlist.', {
        action: { label: 'Sign in', onClick: () => router.push(`/signin?next=${encodeURIComponent(pathname)}`) },
      })
      return
    }

    const adding = !saved.has(productId)
    mark(productId, adding) // show the change straight away, and undo it if saving fails
    const response = await fetch('/api/wishlist', {
      method: adding ? 'POST' : 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    }).catch(() => null)

    if (!response?.ok) {
      mark(productId, !adding)
      toast.error('Your wishlist could not be updated. Try again.')
      return
    }
    toast.success(adding ? `${name} saved to your wishlist` : `${name} removed from your wishlist`)
    router.refresh()
  }

  return (
    <WishlistContext.Provider value={{ isSaved: (id) => saved.has(id), toggle }}>
      {children}
    </WishlistContext.Provider>
  )
}
