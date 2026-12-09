import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type MeterTone = 'success' | 'attention' | 'danger' | 'accent' | 'neutral'

const FILL: Record<MeterTone, string> = {
  success: 'bg-[var(--fgColor-success)]',
  attention: 'bg-[var(--fgColor-attention)]',
  danger: 'bg-[var(--fgColor-danger)]',
  accent: 'bg-accent-emphasis',
  neutral: 'bg-[var(--chart-neutral)]',
}

export function Meter({
  label,
  value,
  max = 100,
  tone = 'accent',
  valueLabel,
}: {
  label: string
  value: number
  max?: number
  tone?: MeterTone
  valueLabel?: string
}): ReactNode {
  const share = max <= 0 ? 0 : Math.min(1, Math.max(0, value / max))
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-body-small">
        <span className="text-fg-muted">{label}</span>
        <span className="text-fg-default tabular-nums">
          {valueLabel ?? `${Math.round(share * 100)}%`}
        </span>
      </div>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-neutral-muted">
        <div
          className={cn('h-full rounded-full', FILL[tone])}
          style={{ width: `${share * 100}%` }}
        />
      </div>
    </div>
  )
}
