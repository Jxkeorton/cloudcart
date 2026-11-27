import type { Metadata } from 'next'
import AdminPage from '@/components/admin/AdminPage'
import ProductForm from '@/components/admin/ProductForm'
import { requireAdmin } from '@/lib/auth/session'
import { getCategories } from '@/lib/db'

export const metadata: Metadata = { title: 'Add product', robots: { index: false } }

export default async function NewProduct() {
  await requireAdmin('/admin/products/new')

  return (
    <AdminPage title="Add product">
      <ProductForm categories={await getCategories()} />
    </AdminPage>
  )
}
