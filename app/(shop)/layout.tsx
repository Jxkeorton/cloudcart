import Layout from '@/components/Layout'

// Every shop page is rendered per request, so prices and stock are always current. This also
// matters once there are several instances: none of them can serve its own out-of-date copy.
export const dynamic = 'force-dynamic'

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <Layout>{children}</Layout>
}
