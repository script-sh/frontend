'use client'

import { type ReactNode, useEffect } from 'react'
import {
  AssistantStatus,
  CardRendererProvider,
  Composer,
  Conversation,
  useChat,
} from '@/features/assistant'
import { useCurrentWorkspace, useSwitchWorkspace } from '@/features/workspaces'
import { renderCard } from './cards'

export function AssistantPage({ sessionId }: { sessionId: string | null }): ReactNode {
  const chat = useChat(sessionId)
  const { current, workspaces } = useCurrentWorkspace()
  const switchWorkspace = useSwitchWorkspace()
  const chatWorkspaceId = chat.session?.workspace_id ?? null

  useEffect(() => {
    if (chatWorkspaceId === null || current === undefined || chatWorkspaceId === current.id) return
    if (workspaces?.some((workspace) => workspace.id === chatWorkspaceId)) {
      switchWorkspace(chatWorkspaceId)
    }
  }, [chatWorkspaceId, current, workspaces, switchWorkspace])

  const workspaceId = chatWorkspaceId ?? current?.id ?? null

  return (
    <div className="flex h-dvh flex-col">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <CardRendererProvider value={renderCard}>
          <Conversation chat={chat} />
        </CardRendererProvider>
        {workspaceId === null ? null : (
          <div className="mx-auto flex w-full max-w-[var(--container-md)] flex-col gap-2 px-6 pt-2 pb-5">
            <Composer chat={chat} workspaceId={workspaceId} />
            <AssistantStatus workspaceId={workspaceId} />
          </div>
        )}
      </section>
    </div>
  )
}
