import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CollectionPage from '@/components/CollectionPage'
import { getCategories, getCategory, getProducts } from '@/lib/db'

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const categories = await getCategories()
  return categories.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getCategory((await params).slug)
  if (!category) return {}
  return { title: category.name, description: `Browse ${category.name.toLowerCase()} at CloudCart.` }
}

export default async function CategoryPage({ params }: Props) {
  const category = await getCategory((await params).slug)
  if (!category) notFound()

  const products = await getProducts(category.slug)

  return (
    <CollectionPage
      title={category.name}
      products={products}
      emptyMessage="Nothing is listed in this category right now."
    />
  )
}
