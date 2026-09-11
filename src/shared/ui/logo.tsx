import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export type LogoProps = { size?: number; className?: string; alt: string }

const DEFAULT_SIZE = 52

export function Logo({ size = DEFAULT_SIZE, className, alt }: LogoProps): ReactNode {
  const dimensions = { width: size, height: size }

  return (
    <span className={cn('inline-flex items-center justify-center', className)}>
      <img
        src="/api/logo/light"
        alt={alt}
        {...dimensions}
        className="block object-contain dark:hidden"
      />
      <img
        src="/api/logo/dark"
        alt={alt}
        {...dimensions}
        className="hidden object-contain dark:block"
      />
    </span>
  )
}
