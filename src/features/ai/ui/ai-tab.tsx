'use client'

import type { ReactNode } from 'react'
import { AssignmentsSection } from './assignments-section'
import { BudgetSection } from './budget-section'
import { ChatModelsSection } from './chat-models-section'
import { ProvidersSection } from './providers-section'

export function AiTab({ workspaceId }: { workspaceId: string }): ReactNode {
  return (
    <>
      <ProvidersSection workspaceId={workspaceId}>
        <AssignmentsSection workspaceId={workspaceId} />
        <ChatModelsSection workspaceId={workspaceId} />
      </ProvidersSection>
      <BudgetSection workspaceId={workspaceId} />
    </>
  )
}
