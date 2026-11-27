import { Input } from '@/components/ui/input'

/** A labelled text input. */
export default function Field({ label, hint, name, ...props }: React.ComponentProps<'input'> & { label: string; hint?: string; name: string }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <Input id={name} name={name} required className="h-11" aria-describedby={hint ? `${name}-hint` : undefined} {...props} />
      {hint && (
        <p id={`${name}-hint`} className="mt-1 text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
