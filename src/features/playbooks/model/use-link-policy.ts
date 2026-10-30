'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  deleteRelease,
  getHold,
  getLimits,
  type LimitsRequest,
  type LinkLimits,
  postRelease,
  putLimits,
  type VersionHold,
} from '../api/link-policy'

export type LinkPolicyView = {
  hold: VersionHold | undefined
  limits: LinkLimits | undefined
  saving: boolean
  saveError: ApiError | null
  releasing: boolean
  releaseError: ApiError | null
  save(request: LimitsRequest, onSaved: () => void): void
  release(): void
  withdraw(): void
}

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useLinkPolicy(versionId: string): LinkPolicyView {
  const queryClient = useQueryClient()
  const hold = useQuery({
    queryKey: queryKeys.versionHold(versionId),
    queryFn: () => getHold(versionId),
  })
  const limits = useQuery({
    queryKey: queryKeys.versionLimits(versionId),
    queryFn: () => getLimits(versionId),
  })

  const saveMutation = useMutation({
    mutationFn: (request: LimitsRequest) => putLimits(versionId, request),
    onSuccess: (saved) => queryClient.setQueryData(queryKeys.versionLimits(versionId), saved),
  })
  const refreshHold = (): void =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.versionHold(versionId) })
  const releaseMutation = useMutation({
    mutationFn: (release: boolean) => (release ? postRelease(versionId) : deleteRelease(versionId)),
    onSettled: refreshHold,
  })

  return {
    hold: hold.data,
    limits: limits.data,
    saving: saveMutation.isPending,
    saveError: asApiError(saveMutation.error),
    releasing: releaseMutation.isPending,
    releaseError: asApiError(releaseMutation.error),
    save: (request, onSaved) => saveMutation.mutate(request, { onSuccess: onSaved }),
    release: () => releaseMutation.mutate(true),
    withdraw: () => releaseMutation.mutate(false),
  }
}
