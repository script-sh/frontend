'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { type CreatedMachineToken, postOnboardingToken } from '../api/machine-tokens'

export type OnboardingToken = CreatedMachineToken

export function useOnboardingToken() {
  const queryClient = useQueryClient()
  return useMutation<CreatedMachineToken, ApiError, string>({
    mutationFn: (workspaceId) => postOnboardingToken(workspaceId),
    gcTime: 0,
    onSuccess: (_created, workspaceId) =>
      void queryClient.invalidateQueries({ queryKey: queryKeys.machineTokens(workspaceId) }),
  })
}
