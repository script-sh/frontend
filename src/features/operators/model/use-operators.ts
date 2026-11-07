'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  getCapabilities,
  getOperatorEvents,
  getOperators,
  getPlaybookChoices,
  type OperatorSettings,
  patchOperator,
  pauseOperator,
  postOperator,
  postOperatorKey,
  putFrozen,
  resumeOperator,
  revokeOperator,
  revokeOperatorKey,
} from '../api/operators'

export function asApiError(cause: unknown): ApiError | null {
  if (cause === null || cause === undefined) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useOperators(workspaceId: string) {
  return useQuery({
    queryKey: queryKeys.operators(workspaceId),
    queryFn: () => getOperators(workspaceId),
  })
}

export function useCapabilities() {
  return useQuery({
    queryKey: queryKeys.capabilities,
    queryFn: getCapabilities,
    staleTime: Number.POSITIVE_INFINITY,
  })
}

export function useOperatorEvents(operatorId: string, page: number) {
  return useQuery({
    queryKey: queryKeys.operatorEvents(operatorId, page),
    queryFn: () => getOperatorEvents(operatorId, page),
  })
}

function useRefresh(workspaceId: string): () => Promise<void> {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.operators(workspaceId) })
}

export function useCreateOperator(workspaceId: string) {
  const refresh = useRefresh(workspaceId)
  return useMutation({
    mutationFn: (body: OperatorSettings & { name: string }) => postOperator(workspaceId, body),
    gcTime: 0,
    onSuccess: () => void refresh(),
  })
}

export function useNewKey(workspaceId: string, operatorId: string) {
  const refresh = useRefresh(workspaceId)
  return useMutation({
    mutationFn: () => postOperatorKey(operatorId),
    gcTime: 0,
    onSuccess: () => void refresh(),
  })
}

export function useOperatorActions(workspaceId: string, operatorId: string) {
  const refresh = useRefresh(workspaceId)
  const settle = { onSettled: () => void refresh() }
  return {
    save: useMutation({
      mutationFn: (body: OperatorSettings) => patchOperator(operatorId, body),
      ...settle,
    }),
    pause: useMutation({ mutationFn: () => pauseOperator(operatorId), ...settle }),
    resume: useMutation({ mutationFn: () => resumeOperator(operatorId), ...settle }),
    revoke: useMutation({ mutationFn: () => revokeOperator(operatorId), ...settle }),
    revokeKey: useMutation({
      mutationFn: (keyId: string) => revokeOperatorKey(operatorId, keyId),
      ...settle,
    }),
  }
}

export function useFreeze(workspaceId: string) {
  const refresh = useRefresh(workspaceId)
  return useMutation({
    mutationFn: (frozen: boolean) => putFrozen(workspaceId, frozen),
    onSettled: () => void refresh(),
  })
}

export function usePlaybookChoices(workspaceId: string) {
  return useQuery({
    queryKey: [...queryKeys.operators(workspaceId), 'playbooks'],
    queryFn: () => getPlaybookChoices(workspaceId),
  })
}
