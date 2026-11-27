'use client'
import { useMemo, useState } from 'react'
import ProductCard from '@/components/ProductCard'
import { Button } from '@/components/ui/button'
import type { Product } from '@/lib/types'

interface Props {
  products: Product[]
  /** Show category filter chips (only appears when there is more than one category to filter by). */
  filters?: boolean
  emptyMessage?: React.ReactNode
  cardHeadingLevel?: 'h2' | 'h3'
}

export default function ProductGrid({ products, filters = false, emptyMessage, cardHeadingLevel }: Props) {
  const [active, setActive] = useState<string>('all')

  // One chip per category that actually has products, as [slug, name] pairs.
  const categories = useMemo(
    () => [...new Map(products.map((p) => [p.categorySlug, p.categoryName]))],
    [products],
  )
  const visible = active === 'all' ? products : products.filter((p) => p.categorySlug === active)
  const showChips = filters && categories.length > 1

  if (products.length === 0) {
    return <div className="rounded-xl bg-surface/60 p-10 text-center text-muted-foreground">{emptyMessage}</div>
  }

  return (
    <div>
      {showChips && (
        <div role="group" aria-label="Filter by category" className="mb-8 flex flex-wrap gap-2">
          {[['all', 'All products'], ...categories].map(([slug, name]) => (
            <Button
              key={slug}
              type="button"
              size="sm"
              variant={active === slug ? 'secondary' : 'outline'}
              aria-pressed={active === slug}
              onClick={() => setActive(slug)}
            >
              {name}
            </Button>
          ))}
        </div>
      )}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
        {visible.map((product, i) => (
          <li key={product.id}>
            <ProductCard product={product} priority={i < 4} headingLevel={cardHeadingLevel} />
          </li>
        ))}
      </ul>
    </div>
  )
}
