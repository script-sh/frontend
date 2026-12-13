'use client'

import type { ReactNode } from 'react'
import { AiTab } from '@/features/ai'
import { InstallSteps } from '@/features/onboarding'
import { AgentsSection } from '@/features/operators'
import { ManagedKeysNotice, WorkspaceSettings } from '@/features/workspaces'

export function WorkspacePage({ id }: { id: string }): ReactNode {
  return (
    <WorkspaceSettings
      workspaceId={id}
      aiTab={({ workspaceId, canEdit, perPerson, organization }) => (
        <AiTab
          workspaceId={workspaceId}
          canEdit={canEdit}
          perPerson={perPerson}
          agents={<AgentsSection workspaceId={workspaceId} canEdit={canEdit} />}
          managedKeys={
            organization === null ? null : <ManagedKeysNotice organization={organization} />
          }
        />
      )}
      tokenInstall={(secret) => <InstallSteps secret={secret} />}
    />
  )
}
