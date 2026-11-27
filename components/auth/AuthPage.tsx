import Container from '@/components/Container'
import SectionHeading from '@/components/SectionHeading'

/** The narrow centred layout shared by the sign-in pages. */
export default function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Container className="py-12 md:py-16">
      <div className="mx-auto max-w-md">
        <SectionHeading as="h1" title={title} className="mb-8" />
        {children}
      </div>
    </Container>
  )
}
