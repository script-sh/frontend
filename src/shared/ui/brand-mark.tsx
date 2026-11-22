import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type BrandMarkProps = { size?: number; className?: string; title?: string }

export function BrandMark({ size = 32, className, title }: BrandMarkProps): ReactNode {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ color: 'var(--button-primary-fgColor)' }}
      className={cn('block shrink-0', className)}
    >
      <rect width="32" height="32" rx="9" style={{ fill: 'var(--button-primary-bgColor-rest)' }} />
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
