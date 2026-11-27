import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { googleEnabled } from '@/auth'
import ActionForm from '@/components/auth/ActionForm'
import AuthPage from '@/components/auth/AuthPage'
import Field from '@/components/auth/Field'
import GoogleButton from '@/components/auth/GoogleButton'
import { signInAction } from '@/lib/auth/actions'
import { safeNext } from '@/lib/auth/safe-next'
import { getCurrentUser } from '@/lib/auth/session'

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } }

const ERRORS: Record<string, string> = {
  email_in_use: 'An account with that email already exists. Sign in with your password.',
  google_unverified: 'Google has not verified that email address, so it cannot be used.',
}

type Props = { searchParams: Promise<{ next?: string; error?: string }> }

export default async function SignIn({ searchParams }: Props) {
  const { next: requested, error } = await searchParams
  const next = safeNext(requested)
  if (await getCurrentUser()) redirect(next)

  return (
    <AuthPage title="Sign in">
      {error && (
        <p role="alert" className="mb-6 rounded-lg bg-surface p-3 font-medium text-brand-700">
          {ERRORS[error] ?? 'Sign-in did not work. Please try again.'}
        </p>
      )}
      {googleEnabled() && <GoogleButton next={next} />}
      <ActionForm action={signInAction} submit="Sign in">
        <input type="hidden" name="next" value={next} />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
      </ActionForm>
      <p className="mt-6 text-center">
        New here?{' '}
        <Link
          href={`/signup?next=${encodeURIComponent(next)}`}
          className="font-semibold text-brand-600 underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </AuthPage>
  )
}
