import { type ReactNode, useId } from 'react'
import { cn } from '@/shared/lib/cn'

export type BrandMarkProps = { size?: number; className?: string; title?: string }

export function BrandMark({ size = 32, className, title }: BrandMarkProps): ReactNode {
  const gradientId = useId()
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ color: 'var(--fgColor-onEmphasis)' }}
      className={cn('block shrink-0', className)}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="0"
          y1="0"
          x2="32"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" style={{ stopColor: 'var(--brand-violet)' }} />
          <stop offset="1" style={{ stopColor: 'var(--brand-teal)' }} />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="8.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.18"
      />
      <path
        d="M9.5 11.5 14 16l-4.5 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M16.5 21h6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}
