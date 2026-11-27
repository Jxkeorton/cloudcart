import type { Metadata } from 'next'
import Image from 'next/image'
import QRCode from 'qrcode'
import ActionForm from '@/components/auth/ActionForm'
import AuthPage from '@/components/auth/AuthPage'
import CodeField from '@/components/auth/CodeField'
import { Button } from '@/components/ui/button'
import { confirmMfaAction, disableMfaAction, startMfaAction } from '@/lib/auth/actions'
import { getPendingEnrolment } from '@/lib/auth/mfa'
import { requireUser } from '@/lib/auth/session'

export const metadata: Metadata = { title: 'Security', robots: { index: false } }

export default async function Security() {
  const user = await requireUser('/account/security')

  if (user.mfaEnabled) {
    return (
      <AuthPage title="Security">
        <p role="status" className="mb-6 rounded-lg bg-surface p-4 font-semibold">
          Two-step sign-in is on.
        </p>
        <p className="mb-6">To turn it off, enter a current code from your authenticator app.</p>
        <ActionForm action={disableMfaAction} submit="Turn off two-step sign-in">
          <CodeField />
        </ActionForm>
      </AuthPage>
    )
  }

  const enrolment = await getPendingEnrolment(user.id)

  if (!enrolment) {
    return (
      <AuthPage title="Security">
        <p className="mb-6">
          Two-step sign-in asks for a code from an authenticator app (such as Google Authenticator or
          Microsoft Authenticator) as well as your usual sign-in.
        </p>
        <form action={startMfaAction}>
          <Button type="submit" size="lg" className="w-full">
            Set up two-step sign-in
          </Button>
        </form>
      </AuthPage>
    )
  }

  // Drawn on the server, so the secret is never sent to a third-party QR code service.
  const qrCode = await QRCode.toDataURL(enrolment.uri, { width: 240, margin: 1 })

  return (
    <AuthPage title="Security">
      <ol className="mb-6 list-decimal space-y-2 pl-5">
        <li>Scan this with your authenticator app.</li>
        <li>Type the six digit code it shows.</li>
      </ol>
      <Image src={qrCode} alt="QR code for your authenticator app" width={240} height={240} unoptimized className="mx-auto" />
      <p className="my-4 text-center text-sm">
        Cannot scan? Enter this key instead:{' '}
        <code data-testid="mfa-secret" className="font-mono font-semibold break-all">
          {enrolment.secret}
        </code>
      </p>
      <ActionForm action={confirmMfaAction} submit="Turn on two-step sign-in">
        <CodeField />
      </ActionForm>
    </AuthPage>
  )
}
