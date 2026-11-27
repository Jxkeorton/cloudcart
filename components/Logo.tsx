import { Cloud } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Text logo for CloudCart. `light` is for dark backgrounds. */
export default function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight uppercase italic',
        light ? 'text-white' : 'text-ink-900',
        className,
      )}
    >
      <Cloud aria-hidden="true" className="size-8 text-brand-500" />
      <span>
        Cloud<span className="text-brand-500">Cart</span>
      </span>
    </span>
  )
}
