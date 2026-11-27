import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AdminPage from '@/components/admin/AdminPage'
import ProductForm from '@/components/admin/ProductForm'
import { requireAdmin } from '@/lib/auth/session'
import { getCategories } from '@/lib/db'
import { getProductById } from '@/lib/db/admin'

export const metadata: Metadata = { title: 'Edit product', robots: { index: false } }

type Props = { params: Promise<{ id: string }> }

export default async function EditProduct({ params }: Props) {
  const { id } = await params
  await requireAdmin(`/admin/products/${encodeURIComponent(id)}/edit`)
  const [product, categories] = await Promise.all([getProductById(id), getCategories()])
  if (!product) notFound()

  return (
    <AdminPage title="Edit product">
      <ProductForm categories={categories} product={product} />
    </AdminPage>
  )
}
