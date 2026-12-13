'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getOrganizationMembers, postTeamMember, type WorkspaceRole } from '../api/workspaces'
import { asApiError } from './use-workspace-admin'

export function useOrganizationMembers(organizationId: string) {
  const query = useQuery({
    queryKey: queryKeys.organizationMembers(organizationId),
    queryFn: () => getOrganizationMembers(organizationId),
  })
  return {
    members: query.data?.items,
    error: query.data === undefined ? asApiError(query.error) : null,
  }
}

export function useAddTeamMember(workspaceId: string) {
  const queryClient = useQueryClient()
  const add = useMutation({
    mutationFn: (body: { user_id: number; role: WorkspaceRole }) =>
      postTeamMember(workspaceId, body),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspaceMembers(workspaceId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspaces })
      void queryClient.invalidateQueries({ queryKey: queryKeys.organizations })
    },
  })
  return {
    add: (userId: number, role: WorkspaceRole) => add.mutate({ user_id: userId, role }),
    addingId: add.isPending ? (add.variables?.user_id ?? null) : null,
    error: asApiError(add.error),
  }
}
