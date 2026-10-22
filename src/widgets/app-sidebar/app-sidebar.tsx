'use client'

import type { ReactNode } from 'react'
import { PlaybookNavList } from '@/features/playbooks'
import { useSession } from '@/features/session'
import { Avatar } from '@/shared/ui/avatar'

export function AppSidebar(): ReactNode {
  const { user } = useSession()

  return (
    <aside className="hidden flex-col gap-4 border-border-muted border-r pr-6 md:flex">
      {user?.username ? (
        <div className="flex items-center gap-2">
          <Avatar seed={user.username} size={20} />
          <span className="min-w-0 truncate text-body-medium text-weight-semibold">
            {user.username}
          </span>
        </div>
      ) : null}
      <PlaybookNavList />
    </aside>
  )
}
