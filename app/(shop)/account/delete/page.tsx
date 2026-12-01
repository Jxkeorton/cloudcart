import type { Metadata } from 'next'
import Link from 'next/link'
import ActionForm from '@/components/auth/ActionForm'
import AuthPage from '@/components/auth/AuthPage'
import CodeField from '@/components/auth/CodeField'
import Field from '@/components/auth/Field'
import { deleteAccountAction } from '@/lib/account/actions'
import { requireUser } from '@/lib/auth/session'
import { getDeletionChecks } from '@/lib/db/account'

export const metadata: Metadata = { title: 'Delete your account', robots: { index: false } }

export default async function DeleteAccount() {
  const user = await requireUser('/account/delete')
  const checks = await getDeletionChecks(user.id)

  return (
    <AuthPage title="Delete your account">
      <div className="mb-6 space-y-3">
        <p>This permanently deletes your account, sign-in details and wishlist. It cannot be undone.</p>
        <p>
          Your past orders are kept for accounting, but your name, email address and delivery address are
          removed from them. See the <Link href="/privacy" className="font-semibold underline underline-offset-4">privacy notice</Link>.
        </p>
        <p>
          Want a copy first?{' '}
          <a href="/api/account/export" className="font-semibold underline underline-offset-4">
            Download your data
          </a>
          .
        </p>
      </div>
      <ActionForm action={deleteAccountAction} submit="Delete my account permanently">
        <Field
          label="Type your email address to confirm"
          name="email"
          type="email"
          autoComplete="off"
          hint={user.email}
        />
        {checks?.passwordHash && (
          <Field label="Password" name="password" type="password" autoComplete="current-password" maxLength={128} />
        )}
        {user.mfaEnabled && <CodeField />}
      </ActionForm>
    </AuthPage>
  )
}
