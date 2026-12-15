'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getFleetHealth, getMachineHealth } from '../api/health'

const REFRESH_MS = 60_000

export function useMachineHealth(id: string) {
  return useQuery({
    queryKey: queryKeys.machineHealth(id),
    queryFn: () => getMachineHealth(id),
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}

export function useFleetHealth(workspaceId: string | null) {
  return useQuery({
    queryKey: queryKeys.workspaceHealth(workspaceId ?? ''),
    queryFn: () => getFleetHealth(workspaceId ?? ''),
    enabled: workspaceId !== null,
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}
