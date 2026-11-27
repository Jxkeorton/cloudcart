'use client'
import Field from '@/components/auth/Field'
import { MAX_IMAGE_BYTES } from '@/lib/image-upload'

/**
 * The image picker. It refuses an oversized file before it is sent, because the server cuts off very
 * large uploads before the app can explain why. The server still checks every file itself.
 */
export default function ImageField({ label }: { label: string }) {
  return (
    <Field
      label={label}
      name="image"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      required={false}
      hint="JPEG, PNG or WebP, up to 2 MB."
      onChange={(event) => {
        const file = event.target.files?.[0]
        const tooBig = Boolean(file && file.size > MAX_IMAGE_BYTES)
        event.target.setCustomValidity(tooBig ? 'The image must be 2 MB or smaller.' : '')
        event.target.reportValidity()
      }}
    />
  )
}
