'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  dismissRecommendation,
  draftRecommendations,
  getRecommendationSummary,
  listRecommendations,
  type RecommendationKey,
} from '../api/recommendations'

const REFRESH_MS = 60_000

export function useMachineRecommendations(machineId: string, includeDismissed: boolean) {
  return useQuery({
    queryKey: queryKeys.machineRecommendations(machineId, includeDismissed),
    queryFn: () => listRecommendations(machineId, includeDismissed),
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}

export function useDismissRecommendation(machineId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: RecommendationKey & { reason?: string }) =>
      dismissRecommendation(machineId, body),
    onSuccess: () => client.invalidateQueries({ queryKey: ['machine-recommendations', machineId] }),
  })
}

export function useRecommendationDraft(machineId: string) {
  return useMutation({
    mutationFn: (items: RecommendationKey[]) => draftRecommendations(machineId, items),
  })
}

export function useRecommendationSummary(workspaceId: string | null) {
  return useQuery({
    queryKey: queryKeys.recommendationSummary(workspaceId ?? ''),
    queryFn: () => getRecommendationSummary(workspaceId ?? ''),
    enabled: workspaceId !== null,
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}
