import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type SkeletonProps = {
  width?: number | string
  height?: number | string
  radius?: 'small' | 'medium' | 'full'
  className?: string
}

const RADIUS_CLASSES: Record<'small' | 'medium' | 'full', string> = {
  small: 'rounded-small',
  medium: 'rounded-medium',
  full: 'rounded-full',
}

export function Skeleton({
  width,
  height,
  radius = 'medium',
  className,
}: SkeletonProps): ReactNode {
  const style: CSSProperties = {
    width,
    height,
  }

  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn('block animate-pulse bg-skeleton', RADIUS_CLASSES[radius], className)}
    />
  )
}
