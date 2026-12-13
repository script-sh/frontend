'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { postWorkspace, type Workspace } from '../api/workspaces'
import { asApiError } from './use-workspace-admin'
import { useCurrentWorkspace } from './use-workspaces'

export function useCreateTeam(onCreated: (team: Workspace) => void) {
  const queryClient = useQueryClient()
  const { select } = useCurrentWorkspace()
  const create = useMutation({
    mutationFn: postWorkspace,
    onSuccess: async (created) => {
      select(created.id)
      void queryClient.invalidateQueries({ queryKey: queryKeys.organizations })
      await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces })
      onCreated(created)
    },
  })
  return {
    create: (name: string) => create.mutate(name),
    pending: create.isPending,
    error: asApiError(create.error),
    reset: create.reset,
  }
}
