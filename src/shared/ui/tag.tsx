import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export function Tag({
  mono = false,
  icon,
  children,
}: {
  mono?: boolean
  icon?: ReactNode
  children: ReactNode
}): ReactNode {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-small border border-border-muted bg-neutral-muted px-1.5 py-px text-body-small text-fg-muted',
        mono && 'font-mono',
      )}
    >
      {icon}
      {children}
    </span>
  )
}
