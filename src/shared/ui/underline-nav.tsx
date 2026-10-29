import type { ReactNode } from 'react'
import type { Href } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { Link } from './link'

export type UnderlineNavProps = { 'aria-label': string; children: ReactNode }

export type UnderlineNavItemProps = {
  href: Href
  selected?: boolean
  counter?: number
  children: ReactNode
}

export function UnderlineNav({ 'aria-label': ariaLabel, children }: UnderlineNavProps): ReactNode {
  return (
    <nav aria-label={ariaLabel} className="border-border-default border-b">
      <ul className="m-0 flex list-none gap-1 p-0">{children}</ul>
    </nav>
  )
}

export function UnderlineNavItem({
  href,
  selected = false,
  counter,
  children,
}: UnderlineNavItemProps): ReactNode {
  return (
    <li>
      <Link
        href={href}
        variant="plain"
        aria-current={selected ? 'page' : undefined}
        className={cn(
          'relative -mb-px flex items-center gap-2 border-b-2 px-3 py-3 text-body-medium text-weight-medium',
          'transition-colors duration-[var(--duration-fast)] ease-[var(--easing)]',
          selected
            ? 'border-[var(--underlineNav-borderColor-active)] text-fg-default'
            : 'border-transparent text-fg-muted hover:text-fg-default',
        )}
      >
        {children}
        {counter !== undefined ? (
          <span className="rounded-full bg-neutral-muted px-2 py-0.5 text-body-small">
            {counter}
          </span>
        ) : null}
      </Link>
    </li>
  )
}
