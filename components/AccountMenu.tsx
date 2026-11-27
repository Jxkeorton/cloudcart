'use client'
import Link from 'next/link'
import { LogIn, User } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { Button } from '@/components/ui/button'
import { signOutAction } from '@/lib/auth/actions'

export interface MenuUser {
  name: string
  isAdmin: boolean
}

const item =
  'flex w-full cursor-pointer items-center rounded-md px-3 py-2 text-left font-medium outline-none data-[highlighted]:bg-accent'

/** Header sign-in button, or the account menu once signed in. */
export default function AccountMenu({ user }: { user: MenuUser | null }) {
  if (!user) {
    return (
      <Button asChild variant="ghost" size="icon">
        <Link href="/signin" aria-label="Sign in">
          <LogIn className="size-6" />
        </Link>
      </Button>
    )
  }

  const links = [
    { href: '/account', label: 'Your account' },
    { href: '/account/orders', label: 'Your orders' },
    { href: '/wishlist', label: 'Wishlist' },
    { href: '/account/security', label: 'Security' },
    ...(user.isAdmin
      ? [
          { href: '/admin/products', label: 'Manage products' },
          { href: '/admin/orders', label: 'Manage orders' },
          { href: '/admin/payments', label: 'Payments' },
        ]
      : []),
  ]

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="ghost" size="icon" aria-label="Account menu">
          <User className="size-6" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="z-50 min-w-56 rounded-xl border border-border bg-popover p-2 shadow-lg"
        >
          <DropdownMenu.Label className="px-3 py-2 text-sm break-all text-muted-foreground">
            {user.name}
          </DropdownMenu.Label>
          {links.map(({ href, label }) => (
            <DropdownMenu.Item key={href} asChild>
              <Link href={href} className={item}>
                {label}
              </Link>
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item className={item} onSelect={() => void signOutAction()}>
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
