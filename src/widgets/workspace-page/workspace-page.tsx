'use client'

import type { ReactNode } from 'react'
import { AiTab } from '@/features/ai'
import { InstallSteps } from '@/features/onboarding'
import { OperatorsTab } from '@/features/operators'
import { WorkspaceSettings } from '@/features/workspaces'

export function WorkspacePage({ id }: { id: string }): ReactNode {
  return (
    <WorkspaceSettings
      workspaceId={id}
      operatorsTab={(workspaceId) => <OperatorsTab workspaceId={workspaceId} />}
      aiTab={(workspaceId) => <AiTab workspaceId={workspaceId} />}
      tokenInstall={(secret) => <InstallSteps secret={secret} />}
    />
  )
}
