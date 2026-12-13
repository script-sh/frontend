'use client'

import { type ReactNode, useState } from 'react'
import type { Provider } from '../api/providers'
import { KeysSection } from './keys-section'
import { type AddState, ModelsSection } from './models-section'
import { SpendingSection } from './spending-section'

export function AiTab({
  workspaceId,
  canEdit,
  perPerson,
  agents,
  managedKeys = null,
}: {
  workspaceId: string
  canEdit: boolean
  perPerson: boolean
  agents: ReactNode
  managedKeys?: ReactNode
}): ReactNode {
  return (
    <WorkspaceAiSettings
      key={workspaceId}
      workspaceId={workspaceId}
      canEdit={canEdit}
      perPerson={perPerson}
      agents={agents}
      managedKeys={managedKeys}
    />
  )
}

function WorkspaceAiSettings({
  workspaceId,
  canEdit,
  perPerson,
  agents,
  managedKeys,
}: {
  workspaceId: string
  canEdit: boolean
  perPerson: boolean
  agents: ReactNode
  managedKeys: ReactNode
}): ReactNode {
  const [connecting, setConnecting] = useState(false)
  const [adding, setAdding] = useState<AddState>({ open: false, source: 'all', nonce: 0 })
  const openAdd = (source: string): void =>
    setAdding((current) => ({ open: true, source, nonce: current.nonce + 1 }))
  const chooseModels = (provider: Provider): void => openAdd(provider.id)

  return (
    <div className="flex flex-col gap-12">
      <ModelsSection
        workspaceId={workspaceId}
        canEdit={canEdit}
        adding={adding}
        onAdd={() => openAdd('all')}
        onAddingChange={(open) => setAdding((current) => ({ ...current, open }))}
        onConnectKey={managedKeys === null ? () => setConnecting(true) : null}
      />
      <KeysSection
        workspaceId={workspaceId}
        canEdit={canEdit}
        connecting={connecting}
        onConnectingChange={setConnecting}
        onConnected={chooseModels}
        managed={managedKeys}
      />
      <SpendingSection workspaceId={workspaceId} canEdit={canEdit} perPerson={perPerson} />
      {agents}
    </div>
  )
}
