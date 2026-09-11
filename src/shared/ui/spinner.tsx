import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { VisuallyHidden } from './visually-hidden'

export type SpinnerProps = { size?: 16 | 24 | 32; label?: string }

export function Spinner({ size = 16, label }: SpinnerProps): ReactNode {
  return (
    <span
      role="status"
      aria-hidden={label ? undefined : 'true'}
      className="inline-flex items-center justify-center"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={cn('text-current motion-safe:animate-spin motion-reduce:animate-pulse')}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
        <path
          d="M22 12a10 10 0 0 0-10-10"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      {label ? <VisuallyHidden>{label}</VisuallyHidden> : null}
    </span>
  )
}
