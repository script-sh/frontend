'use client'

import type { ComponentProps, ReactNode } from 'react'
import type { Href } from '@/shared/config/routes'
import { Link as NavigationLink } from '@/shared/i18n/navigation'
import { cn } from '@/shared/lib/cn'

export type LinkProps = Omit<ComponentProps<'a'>, 'href'> & {
  href: Href
  variant?: 'accent' | 'muted' | 'plain'
  external?: boolean
}

const VARIANT_CLASSES: Record<NonNullable<LinkProps['variant']>, string> = {
  accent: 'text-fg-accent hover:underline',
  muted: 'text-fg-muted hover:underline',
  plain: 'text-inherit no-underline hover:underline',
}

export function Link({
  href,
  variant = 'accent',
  external = false,
  className,
  children,
  ...props
}: LinkProps): ReactNode {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer noopener"
        className={cn(VARIANT_CLASSES[variant], className)}
        {...props}
      >
        {children}
      </a>
    )
  }

  return (
    <NavigationLink
      {...(props as ComponentProps<typeof NavigationLink>)}
      href={href}
      className={cn(VARIANT_CLASSES[variant], className)}
    >
      {children}
    </NavigationLink>
  )
}
