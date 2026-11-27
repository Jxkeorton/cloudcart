import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import ActionForm from '@/components/auth/ActionForm'
import AuthPage from '@/components/auth/AuthPage'
import CodeField from '@/components/auth/CodeField'
import { Button } from '@/components/ui/button'
import { signOutAction, verifyCodeAction } from '@/lib/auth/actions'
import { safeNext } from '@/lib/auth/safe-next'
import { getSessionState } from '@/lib/auth/session'

export const metadata: Metadata = { title: 'Enter your code', robots: { index: false } }

type Props = { searchParams: Promise<{ next?: string }> }

export default async function Verify({ searchParams }: Props) {
  const next = safeNext((await searchParams).next)
  const { user, needsCode } = await getSessionState()
  // People without two-step sign-in pass straight through.
  if (user) redirect(next)
  if (!needsCode) redirect('/signin')

  return (
    <AuthPage title="Enter your code">
      <p className="mb-6">Open your authenticator app and type the current code for CloudCart.</p>
      <ActionForm action={verifyCodeAction} submit="Verify">
        <input type="hidden" name="next" value={next} />
        <CodeField />
      </ActionForm>
      <form action={signOutAction} className="mt-4 text-center">
        <Button type="submit" variant="link">
          Cancel and sign out
        </Button>
      </form>
    </AuthPage>
  )
}
