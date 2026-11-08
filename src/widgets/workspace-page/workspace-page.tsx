'use client'

import type { ReactNode } from 'react'
import { ProvidersSection } from '@/features/ai'
import { OperatorsTab } from '@/features/operators'
import { WorkspaceSettings } from '@/features/workspaces'

export function WorkspacePage({ id }: { id: string }): ReactNode {
  return (
    <WorkspaceSettings
      workspaceId={id}
      operatorsTab={(workspaceId) => <OperatorsTab workspaceId={workspaceId} />}
      aiTab={(workspaceId) => <ProvidersSection workspaceId={workspaceId} />}
    />
  )
}
