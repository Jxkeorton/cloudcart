import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import AdminPage from '@/components/admin/AdminPage'
import StockForm from '@/components/admin/StockForm'
import { Button } from '@/components/ui/button'
import { requireAdmin } from '@/lib/auth/session'
import { getAdminProducts } from '@/lib/db/admin'
import { formatPrice } from '@/lib/format'

export const metadata: Metadata = { title: 'Manage products', robots: { index: false } }

export default async function AdminProducts() {
  await requireAdmin('/admin/products')
  const products = await getAdminProducts()

  return (
    <AdminPage title="Products">
      <Button asChild className="mb-6">
        <Link href="/admin/products/new">Add product</Link>
      </Button>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left">
          <thead>
            <tr className="border-b-2 border-surface-strong">
              {['Product', 'Category', 'Price', 'Stock', ''].map((heading, i) => (
                <th key={i} scope="col" className="py-3 pr-4 font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b border-border">
                <td className="py-3 pr-4">
                  <Link href={`/product/${product.slug}`} className="flex items-center gap-3 font-semibold hover:underline">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-surface">
                      <Image src={product.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                    </span>
                    {product.name}
                  </Link>
                </td>
                <td className="py-3 pr-4">{product.categoryName}</td>
                <td className="py-3 pr-4">{formatPrice(product.price)}</td>
                <td className="py-3 pr-4">
                  <StockForm id={product.id} name={product.name} stock={product.stock} />
                </td>
                <td className="py-3">
                  <Button asChild size="sm" variant="link">
                    <Link href={`/admin/products/${product.id}/edit`} aria-label={`Edit ${product.name}`}>
                      Edit
                    </Link>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPage>
  )
}
