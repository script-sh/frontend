'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { deleteIpRule, postIpRule } from '../api/ip-rules'
import type { IpRule, IpRuleRequest } from '../api/types'
import { ipRulesQueryOptions } from './queries'

export type IpRulesView = {
  rules: IpRule[] | undefined
  loadError: ApiError | null
  adding: boolean
  addError: ApiError | null
  removingId: number | null
  removeError: ApiError | null
  add(rule: IpRuleRequest, onAdded: () => void): void
  remove(ruleId: number): void
  retry(): void
}

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useIpRules(playbookId: string): IpRulesView {
  const queryClient = useQueryClient()
  const query = useQuery(ipRulesQueryOptions(playbookId))
  const key = queryKeys.playbookIpRules(playbookId)

  const addMutation = useMutation({
    mutationFn: (rule: IpRuleRequest) => postIpRule(playbookId, rule),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: key }),
  })

  const removeMutation = useMutation({
    mutationFn: (ruleId: number) => deleteIpRule(playbookId, ruleId),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key }),
  })

  return {
    rules: query.data?.items,
    loadError: query.data === undefined ? query.error : null,
    adding: addMutation.isPending,
    addError: asApiError(addMutation.error),
    removingId: removeMutation.isPending ? (removeMutation.variables ?? null) : null,
    removeError: asApiError(removeMutation.error),
    add: (rule, onAdded) => addMutation.mutate(rule, { onSuccess: onAdded }),
    remove: (ruleId) => removeMutation.mutate(ruleId),
    retry: () => void query.refetch(),
  }
}
