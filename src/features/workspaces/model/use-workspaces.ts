'use client'

import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/features/session'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  getOrganizations,
  getWorkspaces,
  type Organization,
  type Workspace,
  type WorkspaceRole,
} from '../api/workspaces'
import { resolveCurrent, scopeOf, storeWorkspace, useStoredWorkspace } from './current-workspace'

export function workspacesQueryOptions() {
  return queryOptions<{ items: Workspace[] }, ApiError>({
    queryKey: queryKeys.workspaces,
    queryFn: getWorkspaces,
    staleTime: 30_000,
  })
}

export function organizationsQueryOptions() {
  return queryOptions<{ items: Organization[] }, ApiError>({
    queryKey: queryKeys.organizations,
    queryFn: getOrganizations,
    staleTime: 30_000,
  })
}

export function useOrganizations(): Organization[] | undefined {
  return useQuery(organizationsQueryOptions()).data?.items
}

export type CurrentWorkspace = {
  workspaces: Workspace[] | undefined
  current: Workspace | undefined
  scope: string | null
  select(id: string | null): void
}

export function useCurrentWorkspace(): CurrentWorkspace {
  const query = useQuery(workspacesQueryOptions())
  const session = useSession()
  const userId = session.status === 'authenticated' ? (session.user?.id ?? null) : null
  const stored = useStoredWorkspace(userId)
  const workspaces = query.data?.items
  return {
    workspaces,
    current: resolveCurrent(workspaces, stored),
    scope: scopeOf(workspaces, stored),
    select: (id) => storeWorkspace(userId, id),
  }
}

export function useWorkspaceScope(): string | null {
  return useCurrentWorkspace().scope
}

export function useWorkspaceRole(workspaceId: string | undefined): WorkspaceRole | null {
  const query = useQuery(workspacesQueryOptions())
  if (workspaceId === undefined) return null
  return query.data?.items.find((workspace) => workspace.id === workspaceId)?.role ?? null
}

export function useSwitchWorkspace(): (id: string) => void {
  const queryClient = useQueryClient()
  const { select } = useCurrentWorkspace()
  return (id) => {
    select(id)
    void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
  }
}
