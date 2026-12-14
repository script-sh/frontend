'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  type AlertRule,
  createAlertRule,
  deleteAlertRule,
  getAlertRules,
  getOpenAlerts,
  muteAlertRule,
  patchAlertRule,
  type RulePatch,
  type RuleRequest,
} from '../api/alerts'

const OPEN_REFRESH_MS = 60_000

export function useOpenAlerts(workspaceId: string | null) {
  return useQuery({
    queryKey: queryKeys.openAlerts(workspaceId ?? ''),
    queryFn: () => getOpenAlerts(workspaceId ?? ''),
    enabled: workspaceId !== null,
    refetchInterval: OPEN_REFRESH_MS,
    retry: false,
  })
}

export function useAlertRules(workspaceId: string) {
  return useQuery({
    queryKey: queryKeys.alertRules(workspaceId),
    queryFn: () => getAlertRules(workspaceId),
  })
}

function useRefresh(workspaceId: string): () => Promise<void> {
  const client = useQueryClient()
  return async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.alertRules(workspaceId) }),
      client.invalidateQueries({ queryKey: queryKeys.openAlerts(workspaceId) }),
    ])
  }
}

export function useCreateRule(workspaceId: string) {
  const refresh = useRefresh(workspaceId)
  return useMutation<AlertRule, Error, RuleRequest>({
    mutationFn: (body) => createAlertRule(workspaceId, body),
    onSuccess: refresh,
  })
}

export function useChangeRule(workspaceId: string) {
  const refresh = useRefresh(workspaceId)
  return useMutation<AlertRule, Error, { id: string; body: RulePatch }>({
    mutationFn: ({ id, body }) => patchAlertRule(id, body),
    onSuccess: refresh,
  })
}

export function useRemoveRule(workspaceId: string) {
  const refresh = useRefresh(workspaceId)
  return useMutation<void, Error, string>({
    mutationFn: deleteAlertRule,
    onSuccess: refresh,
  })
}

export function useMuteRule(workspaceId: string) {
  const refresh = useRefresh(workspaceId)
  return useMutation<AlertRule, Error, { id: string; minutes: number }>({
    mutationFn: ({ id, minutes }) => muteAlertRule(id, minutes),
    onSuccess: refresh,
  })
}
