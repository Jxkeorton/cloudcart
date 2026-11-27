'use client'
import { useState } from 'react'
import { Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useWishlist } from '@/components/wishlist/WishlistProvider'
import { cn } from '@/lib/utils'

interface Props {
  productId: string
  name: string
  /** Show words beside the heart (product page) rather than the heart alone (product cards). */
  withText?: boolean
  className?: string
}

export default function WishlistButton({ productId, name, withText = false, className }: Props) {
  const { isSaved, toggle } = useWishlist()
  const [busy, setBusy] = useState(false)
  const saved = isSaved(productId)

  return (
    <Button
      type="button"
      variant={withText ? 'outline' : 'ghost'}
      size={withText ? 'default' : 'icon-sm'}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      disabled={busy}
      className={cn(!withText && 'rounded-full bg-white/90 text-ink-700 shadow-md hover:bg-white', className)}
      onClick={async () => {
        setBusy(true)
        await toggle(productId, name)
        setBusy(false)
      }}
    >
      <Heart className={cn(saved && 'fill-current text-brand-600')} />
      {withText && (saved ? 'Saved to wishlist' : 'Save to wishlist')}
    </Button>
  )
}
