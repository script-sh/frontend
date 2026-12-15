'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getTopology, refreshTopology } from '../api/topology'

export function useTopology(workspaceId: string | null) {
  return useQuery({
    queryKey: queryKeys.fleetTopology(workspaceId ?? ''),
    queryFn: () => getTopology(workspaceId ?? ''),
    enabled: workspaceId !== null,
    retry: false,
    refetchInterval: 15_000,
  })
}

export function useRefreshTopology(workspaceId: string | null) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => refreshTopology(workspaceId ?? ''),
    onSuccess: () => {
      for (const delay of [4_000, 9_000, 16_000]) {
        window.setTimeout(() => {
          void client.invalidateQueries({ queryKey: queryKeys.fleetTopology(workspaceId ?? '') })
        }, delay)
      }
    },
  })
}
