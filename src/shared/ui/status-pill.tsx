import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type StatusTone = 'success' | 'attention' | 'danger' | 'accent' | 'neutral'

const TONE: Record<StatusTone, { pill: string; dot: string }> = {
  success: { pill: 'text-fg-success bg-success-muted', dot: 'bg-[var(--fgColor-success)]' },
  attention: { pill: 'text-fg-attention bg-attention-muted', dot: 'bg-[var(--fgColor-attention)]' },
  danger: { pill: 'text-fg-danger bg-danger-muted', dot: 'bg-[var(--fgColor-danger)]' },
  accent: { pill: 'text-fg-accent bg-accent-muted', dot: 'bg-accent-emphasis' },
  neutral: { pill: 'text-fg-muted bg-neutral-muted', dot: 'bg-[var(--fgColor-subtle)]' },
}

export function StatusPill({
  tone,
  pulse = false,
  children,
}: {
  tone: StatusTone
  pulse?: boolean
  children: ReactNode
}): ReactNode {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-body-small text-weight-medium',
        TONE[tone].pill,
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-1.5 rounded-full', TONE[tone].dot, pulse && 'dictation-dot')}
      />
      {children}
    </span>
  )
}
