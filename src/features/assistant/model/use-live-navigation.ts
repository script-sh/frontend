'use client'

import { useEffect } from 'react'
import { useSession } from '@/features/session'
import { useCurrentWorkspace, useSwitchWorkspace } from '@/features/workspaces'
import { usePathname, useRouter } from '@/shared/i18n/navigation'
import { requestSpotlight } from '@/shared/lib/spotlight/spotlight'
import { executeLive, isAssistantPath } from './navigation'
import { setPanelChat, setPanelOpen } from './store'
import type { Chat } from './use-chat'

export function useLiveNavigation(chat: Chat): void {
  const router = useRouter()
  const pathname = usePathname()
  const session = useSession()
  const { current, workspaces } = useCurrentWorkspace()
  const switchWorkspace = useSwitchWorkspace()
  const userId = session.user?.id ?? null
  const sessionId = chat.sessionId
  const chatWorkspaceId = chat.session?.workspace_id ?? null
  const parts = chat.parts?.parts ?? null
  const currentId = current?.id ?? null

  useEffect(() => {
    if (sessionId === null || chatWorkspaceId === null || parts === null) return
    if (workspaces === undefined) return
    executeLive(
      sessionId,
      parts,
      chatWorkspaceId,
      workspaces.map((workspace) => workspace.id),
      {
        currentWorkspaceId: currentId,
        switchWorkspace,
        reveal: () => {
          setPanelChat(userId, chatWorkspaceId, sessionId)
          if (isAssistantPath(pathname)) setPanelOpen(userId, true)
        },
        push: (href) => router.push(href),
        replace: (href) => router.replace(href),
        spotlight: requestSpotlight,
      },
    )
  }, [
    sessionId,
    chatWorkspaceId,
    parts,
    workspaces,
    currentId,
    switchWorkspace,
    userId,
    pathname,
    router,
  ])
}
