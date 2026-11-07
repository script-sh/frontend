'use client'

import type { ReactNode } from 'react'
import { usePendingCount } from '../model/use-change-requests'

export function PendingRequestsBadge({ workspaceId }: { workspaceId: string | null }): ReactNode {
  const pending = usePendingCount(workspaceId)
  if (pending.data === undefined || pending.data === 0) return null
  return (
    <span className="ml-auto rounded-full bg-[var(--bgColor-accent-emphasis)] px-1.5 text-body-small text-[var(--fgColor-onEmphasis)] tabular-nums">
      {pending.data}
    </span>
  )
}
