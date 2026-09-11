import type { ReactNode } from 'react'
import { Skeleton } from '@/shared/ui/skeleton'

export function SessionSkeleton(): ReactNode {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex h-[var(--header-height)] items-center justify-between border-b border-border-default px-4">
        <Skeleton width={96} height={20} />
        <Skeleton width={32} height={32} radius="full" />
      </div>
      <div className="flex-1 p-6">
        <Skeleton width="100%" height={160} radius="medium" />
      </div>
    </div>
  )
}
