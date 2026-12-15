import type { ReactNode } from 'react'
import type { MeterTone } from '@/shared/ui/chart/meter'

const RADIUS = 42
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const STROKE: Record<MeterTone, string> = {
  success: 'stroke-[var(--fgColor-success)]',
  attention: 'stroke-[var(--fgColor-attention)]',
  danger: 'stroke-[var(--fgColor-danger)]',
  accent: 'stroke-accent-emphasis',
  neutral: 'stroke-[var(--chart-neutral)]',
}

export function HealthRing({
  score,
  tone,
  label,
}: {
  score: number | null
  tone: MeterTone
  label: string
}): ReactNode {
  const share = score === null ? 0 : Math.min(1, Math.max(0, score / 100))
  return (
    <div role="img" aria-label={label} className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="9"
          className="stroke-neutral-muted"
        />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - share)}
          className={STROKE[tone]}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-title-large text-fg-default text-weight-semibold tabular-nums">
        {score ?? '—'}
      </span>
    </div>
  )
}
