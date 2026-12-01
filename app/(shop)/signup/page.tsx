import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { googleEnabled } from '@/auth'
import ActionForm from '@/components/auth/ActionForm'
import AuthPage from '@/components/auth/AuthPage'
import Field from '@/components/auth/Field'
import GoogleButton from '@/components/auth/GoogleButton'
import { registerAction } from '@/lib/auth/actions'
import { safeNext } from '@/lib/auth/safe-next'
import { getCurrentUser } from '@/lib/auth/session'

export const metadata: Metadata = { title: 'Create an account', robots: { index: false } }

type Props = { searchParams: Promise<{ next?: string }> }

export default async function SignUp({ searchParams }: Props) {
  const next = safeNext((await searchParams).next)
  if (await getCurrentUser()) redirect(next)

  return (
    <AuthPage title="Create account">
      {googleEnabled() && <GoogleButton next={next} />}
      <ActionForm action={registerAction} submit="Create account">
        <input type="hidden" name="next" value={next} />
        <Field label="Name" name="name" autoComplete="name" maxLength={100} />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          hint="At least 10 characters."
        />
      </ActionForm>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        See how we use your details in the{' '}
        <Link href="/privacy" className="underline underline-offset-4">
          privacy notice
        </Link>
        .
      </p>
      <p className="mt-6 text-center">
        Already have an account?{' '}
        <Link
          href={`/signin?next=${encodeURIComponent(next)}`}
          className="font-semibold text-brand-600 underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </AuthPage>
  )
}
