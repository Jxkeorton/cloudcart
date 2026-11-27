'use client'
import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { MessageCircle, Truck } from 'lucide-react'
import { toast } from 'sonner'
import QuantityStepper from '@/components/QuantityStepper'
import { Button } from '@/components/ui/button'
import WishlistButton from '@/components/wishlist/WishlistButton'
import { useCartStore } from '@/lib/cart-store'
import { formatPrice } from '@/lib/format'
import type { Product } from '@/lib/types'

export default function ProductDetails({ product }: { product: Product }) {
  const [qty, setQty] = useState(1)
  const add = useCartStore((s) => s.add)
  const setOpen = useCartStore((s) => s.setOpen)
  const { name } = product

  const addToBag = () => {
    add(product, qty)
    toast.success(`${qty} × ${name} added to your bag`)
  }
  const buyNow = () => {
    add(product, qty)
    setOpen(true)
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface">
        <Image
          src={product.imageUrl}
          alt={name}
          fill
          priority
          sizes="(min-width: 1024px) 55vw, 100vw"
          className="animate-rise object-cover"
        />
      </div>

      <div className="lg:sticky lg:top-28 lg:self-start">
        <p className="mb-2 font-display text-lg font-bold tracking-widest uppercase italic text-brand-600">
          {product.categoryName}
        </p>
        <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight uppercase italic text-ink-900 md:text-6xl">
          {name}
        </h1>
        <p className="mt-4 font-display text-4xl font-extrabold italic text-ink-700">
          {formatPrice(product.price)}
        </p>
        <p className="mt-6 text-lg leading-relaxed text-ink-700">{product.description}</p>

        {product.stock <= 0 ? (
          <div className="mt-8 rounded-xl bg-surface p-5">
            <p className="font-display text-2xl font-bold tracking-wide uppercase italic">Sold out</p>
            <p className="mt-1 text-muted-foreground">
              <Link href="/contact" className="font-semibold text-brand-600 underline underline-offset-4">
                Contact us
              </Link>{' '}
              to ask about availability.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            <p className="text-sm font-semibold text-ink-700">
              {product.stock <= 5 ? `Only ${product.stock} left` : `${product.stock} in stock`}
            </p>
            <div className="flex items-center gap-4">
              <span className="font-display text-xl font-bold tracking-wide uppercase italic">Quantity</span>
              <QuantityStepper value={qty} onChange={setQty} label={name} />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="button" size="lg" className="flex-1" onClick={addToBag}>
                Add to bag
              </Button>
              <Button type="button" size="lg" variant="secondary" className="flex-1" onClick={buyNow}>
                Buy now
              </Button>
            </div>
          </div>
        )}

        <WishlistButton productId={product.id} name={name} withText className="mt-4 w-full sm:w-auto" />

        <ul className="mt-8 space-y-3 border-t border-border pt-6 text-sm text-ink-700">
          <li className="flex items-center gap-3">
            <Truck className="size-5 shrink-0 text-ink-500" />
            Delivery to UK addresses only. This is a demo, so nothing is shipped.
          </li>
          <li className="flex items-center gap-3">
            <MessageCircle className="size-5 shrink-0 text-ink-500" />
            <span>
              Need help choosing?{' '}
              <Link href="/contact" className="font-semibold text-brand-600 underline underline-offset-4">
                Ask us
              </Link>
            </span>
          </li>
        </ul>
      </div>
    </div>
  )
}
