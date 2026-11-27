import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, Inter } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import CartHydrator from '@/components/CartHydrator'
import { siteUrl } from '@/lib/site'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
// Display face for headings.
const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  style: ['normal', 'italic'],
  variable: '--font-barlow',
  display: 'swap',
})

export const viewport: Viewport = { themeColor: '#1e3a5f' }

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'CloudCart', template: '%s | CloudCart' },
  description:
    'CloudCart is a demonstration online store: electronics, homeware, clothing and accessories.',
  openGraph: { siteName: 'CloudCart', locale: 'en_GB', type: 'website' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${barlow.variable}`}>
        <CartHydrator />
        {children}
        <Toaster />
      </body>
    </html>
  )
}
