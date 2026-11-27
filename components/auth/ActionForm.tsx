'use client'
import { useActionState } from 'react'
import { Button } from '@/components/ui/button'
import type { FormState } from '@/lib/auth/actions'

interface Props {
  action: (previous: FormState, formData: FormData) => Promise<FormState>
  submit: string
  children: React.ReactNode
}

/** A form that runs a server action, shows its error message and disables the button while busy. */
export default function ActionForm({ action, submit, children }: Props) {
  const [state, formAction, pending] = useActionState(action, {})

  return (
    <form action={formAction} className="space-y-5">
      {children}
      {state.error && (
        <p role="alert" className="rounded-lg bg-surface p-3 font-medium text-brand-700">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? 'Please wait…' : submit}
      </Button>
    </form>
  )
}
