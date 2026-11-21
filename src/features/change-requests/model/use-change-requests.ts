'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  type ChangeRequestDetail,
  decideChangeRequest,
  getChangeRequest,
  getChangeRequests,
  getMachineNamePage,
  getPendingCount,
  getVersionWait,
  MACHINE_PAGE,
  type RequestState,
} from '../api/change-requests'
import { resolveNames } from './machine-names'
import { pollInterval } from './request-view'

export function useChangeRequests(
  workspaceId: string,
  state: RequestState | undefined,
  page: number,
) {
  return useQuery({
    queryKey: queryKeys.changeRequests(workspaceId, state ?? null, page),
    queryFn: () => getChangeRequests(workspaceId, state, page),
  })
}

export function usePendingCount(workspaceId: string | null) {
  return useQuery({
    queryKey: queryKeys.pendingRequests(workspaceId ?? ''),
    queryFn: () => getPendingCount(workspaceId ?? ''),
    enabled: workspaceId !== null,
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  })
}

function waitsOnVersion(detail: ChangeRequestDetail | undefined): string | null {
  if (detail === undefined || detail.version_id === null) return null
  return detail.rollout_state === 'waiting' ? detail.version_id : null
}

export function useVersionWait(detail: ChangeRequestDetail | undefined) {
  const versionId = waitsOnVersion(detail)
  return useQuery({
    queryKey: ['change-request-version', versionId],
    queryFn: () => getVersionWait(versionId ?? ''),
    enabled: versionId !== null,
    refetchInterval: 30000,
  })
}

export function useChangeRequest(id: string, awaitingSecondAdmin: boolean) {
  return useQuery({
    queryKey: queryKeys.changeRequest(id),
    queryFn: () => getChangeRequest(id),
    refetchInterval: (query) =>
      query.state.data === undefined ? false : pollInterval(query.state.data, awaitingSecondAdmin),
  })
}

export function useMachineNames(workspaceId: string | undefined, ids: readonly string[]) {
  return useQuery({
    queryKey: ['change-request-machines', workspaceId, [...ids].sort()],
    queryFn: () =>
      resolveNames(ids, (page) => getMachineNamePage(workspaceId ?? '', page), MACHINE_PAGE),
    enabled: workspaceId !== undefined && ids.length > 0,
    staleTime: 60000,
  })
}

export function useDecision(id: string, workspaceId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ decision, reason }: { decision: 'approve' | 'reject'; reason: string }) =>
      decideChangeRequest(id, decision, reason),
    onSuccess: (detail) => {
      queryClient.setQueryData(queryKeys.changeRequest(id), detail)
      if (detail.playbook_id === null) return
      void queryClient.invalidateQueries({ queryKey: queryKeys.playbook(detail.playbook_id) })
      void queryClient.invalidateQueries({ queryKey: ['playbook-versions', detail.playbook_id] })
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.changeRequest(id) })
      if (workspaceId !== undefined) {
        void queryClient.invalidateQueries({ queryKey: ['change-requests', workspaceId] })
      }
    },
  })
}
