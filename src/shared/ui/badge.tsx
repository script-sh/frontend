import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type BadgeProps = {
  tone?: 'neutral' | 'success' | 'attention' | 'danger' | 'accent'
  children: ReactNode
}

const TONE_CLASSES: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'border-border-default bg-neutral-muted text-fg-muted',
  success: 'border-[var(--borderColor-success-muted)] bg-success-muted text-fg-success',
  attention: 'border-[var(--borderColor-attention-muted)] bg-attention-muted text-fg-attention',
  danger: 'border-[var(--borderColor-danger-muted)] bg-danger-muted text-fg-danger',
  accent: 'border-[var(--borderColor-accent-muted)] bg-accent-muted text-fg-accent',
}

export function Badge({ tone = 'neutral', children }: BadgeProps): ReactNode {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-px text-body-small text-weight-medium',
        TONE_CLASSES[tone],
      )}
    >
      {children}
    </span>
  )
}
