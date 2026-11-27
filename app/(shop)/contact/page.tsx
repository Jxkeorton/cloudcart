import type { Metadata } from 'next'
import { Mail } from 'lucide-react'
import Container from '@/components/Container'
import SectionHeading from '@/components/SectionHeading'

export const metadata: Metadata = {
  title: 'Contact',
  description: 'How to get in touch with CloudCart.',
}

// Placeholder address on the reserved .example domain: this demo store has no real inbox.
const email = 'support@cloudcart.example'

export default function Contact() {
  return (
    <Container className="py-12 md:py-20">
      <SectionHeading as="h1" eyebrow="Get in touch" title="Contact us">
        CloudCart is a demonstration store, so this address is a placeholder.
      </SectionHeading>

      <p className="mt-10 flex items-center gap-3 text-lg font-semibold text-ink-900">
        <Mail className="size-6 text-brand-600" />
        <a href={`mailto:${email}`} className="break-all underline underline-offset-4">
          {email}
        </a>
      </p>
    </Container>
  )
}
