'use client'

import {
  type UseMutationResult,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { type AssistantState, getAssistant, putAssistant } from '../api/assistant'

const STALE_MS = 30_000

export function useAssistantState(workspaceId: string | null) {
  return useQuery<AssistantState, ApiError>({
    queryKey: queryKeys.assistant(workspaceId ?? ''),
    queryFn: () => getAssistant(workspaceId ?? ''),
    enabled: workspaceId !== null && workspaceId !== '',
    staleTime: STALE_MS,
  })
}

export function useAssistantSwitch(
  workspaceId: string,
): UseMutationResult<AssistantState, ApiError, boolean> {
  const queryClient = useQueryClient()
  return useMutation<AssistantState, ApiError, boolean>({
    mutationFn: (enabled) => putAssistant(workspaceId, enabled),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.assistant(workspaceId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.operators(workspaceId) }),
      ]),
  })
}
