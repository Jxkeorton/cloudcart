import Field from '@/components/auth/Field'

/** The six digit code from an authenticator app. */
export default function CodeField() {
  return (
    <Field
      label="Six digit code"
      name="code"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9 ]{6,7}"
      maxLength={7}
      autoFocus
    />
  )
}
