'use client'

import type { ReactNode } from 'react'
import { AssignmentsSection } from './assignments-section'
import { ProvidersSection } from './providers-section'

export function AiTab({ workspaceId }: { workspaceId: string }): ReactNode {
  return (
    <>
      <AssignmentsSection workspaceId={workspaceId} />
      <ProvidersSection workspaceId={workspaceId} />
    </>
  )
}
