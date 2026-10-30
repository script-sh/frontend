'use client'

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  type ActivityEntry,
  deleteWorkspaceIpRule,
  getActivity,
  getPolicy,
  getWorkspaceIpRules,
  postWorkspaceIpRule,
  putPolicy,
  type WorkspaceIpRule,
  type WorkspacePolicy,
} from '../api/policy'

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

export function useWorkspacePolicy(workspaceId: string) {
  const queryClient = useQueryClient()
  const key = queryKeys.workspacePolicy(workspaceId)
  const query = useQuery({ queryKey: key, queryFn: () => getPolicy(workspaceId) })
  const mutation = useMutation({
    mutationFn: (policy: WorkspacePolicy) => putPolicy(workspaceId, policy),
    onSuccess: (saved) => {
      queryClient.setQueryData(key, saved)
      void queryClient.invalidateQueries({ queryKey: ['workspace-activity', workspaceId] })
    },
  })
  return {
    policy: query.data,
    saving: mutation.isPending,
    saveError: asApiError(mutation.error),
    save: (policy: WorkspacePolicy) => mutation.mutate(policy),
  }
}

export function useWorkspaceIpRules(workspaceId: string) {
  const queryClient = useQueryClient()
  const key = queryKeys.workspaceIpRules(workspaceId)
  const query = useQuery({ queryKey: key, queryFn: () => getWorkspaceIpRules(workspaceId) })
  const refresh = (): void => {
    void queryClient.invalidateQueries({ queryKey: key })
    void queryClient.invalidateQueries({ queryKey: ['workspace-activity', workspaceId] })
  }
  const add = useMutation({
    mutationFn: (body: { mode: 'allow' | 'deny'; cidr: string }) =>
      postWorkspaceIpRule(workspaceId, body),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: (ruleId: number) => deleteWorkspaceIpRule(workspaceId, ruleId),
    onSettled: refresh,
  })
  return {
    rules: query.data?.items as WorkspaceIpRule[] | undefined,
    adding: add.isPending,
    addError: asApiError(add.error),
    removingId: remove.isPending ? (remove.variables ?? null) : null,
    add: (body: { mode: 'allow' | 'deny'; cidr: string }, onAdded: () => void) =>
      add.mutate(body, { onSuccess: onAdded }),
    remove: (ruleId: number) => remove.mutate(ruleId),
  }
}

export function useWorkspaceActivity(workspaceId: string) {
  const [page, setPage] = useState(0)
  const query = useQuery({
    queryKey: queryKeys.workspaceActivity(workspaceId, page),
    queryFn: () => getActivity(workspaceId, page),
    placeholderData: keepPreviousData,
  })
  return {
    entries: query.data?.items as ActivityEntry[] | undefined,
    total: query.data?.total ?? 0,
    page,
    setPage,
  }
}
