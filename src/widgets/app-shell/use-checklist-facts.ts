'use client'

import { useQuery } from '@tanstack/react-query'
import { useSessionList } from '@/features/assistant'
import { useWorkspaceMachines } from '@/features/fleet'
import type { ChecklistFacts } from '@/features/onboarding'
import { playbooksQueryOptions } from '@/features/playbooks'
import { allows, type Workspace } from '@/features/workspaces'

export function useChecklistFacts(
  current: Workspace | undefined,
  scope: string | null,
): ChecklistFacts {
  const workspaceId = current?.id ?? null
  const machines = useWorkspaceMachines(workspaceId)
  const playbooks = useQuery({ ...playbooksQueryOptions(scope, 1), enabled: current !== undefined })
  const chats = useSessionList(workspaceId)
  const invites =
    current !== undefined && current.kind === 'organization' && allows(current.role, 'manage')

  return {
    machines: machines.data === undefined ? undefined : machines.data.total > 0,
    playbooks: playbooks.data === undefined ? undefined : playbooks.data.total > 0,
    chats: chats.data === undefined ? undefined : (chats.data.pages[0]?.items.length ?? 0) > 0,
    invite:
      current !== undefined && invites
        ? { workspaceId: current.id, teammates: current.member_count > 1 }
        : null,
  }
}
