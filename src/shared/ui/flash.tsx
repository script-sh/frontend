import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type FlashProps = {
  tone?: 'info' | 'success' | 'warning' | 'danger'
  icon?: ReactNode
  title?: string
  children: ReactNode
}

const TONE_CLASSES: Record<NonNullable<FlashProps['tone']>, string> = {
  info: 'bg-accent-muted border-[var(--borderColor-accent-muted)] text-fg-default',
  success: 'bg-success-muted border-[var(--borderColor-success-muted)] text-fg-default',
  warning: 'bg-attention-muted border-[var(--borderColor-attention-muted)] text-fg-default',
  danger: 'bg-danger-muted border-[var(--borderColor-danger-muted)] text-fg-default',
}

export function Flash({ tone = 'info', icon, title, children }: FlashProps): ReactNode {
  return (
    <div
      role={tone === 'danger' ? 'alert' : undefined}
      className={cn(
        'flex gap-3 rounded-medium border px-4 py-3 text-body-medium',
        TONE_CLASSES[tone],
      )}
    >
      {icon ? (
        <span className="mt-0.5 shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <div>
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  )
}
