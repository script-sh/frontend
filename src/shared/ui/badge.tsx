import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type BadgeProps = {
  tone?: 'neutral' | 'success' | 'attention' | 'accent'
  children: ReactNode
}

const TONE_CLASSES: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'border-border-default text-fg-muted',
  success: 'border-[var(--borderColor-success-muted)] text-fg-success',
  attention: 'border-[var(--borderColor-attention-muted)] text-fg-attention',
  accent: 'border-[var(--borderColor-accent-muted)] text-fg-accent',
}

export function Badge({ tone = 'neutral', children }: BadgeProps): ReactNode {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-body-small',
        TONE_CLASSES[tone],
      )}
    >
      {children}
    </span>
  )
}
