'use client'

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getMachineInventory, requestScan, searchFleet } from '../api/inventory'
import type { SearchFilter } from './search-filter'

const REFRESH_MS = 60_000

export function useMachineInventory(id: string) {
  return useQuery({
    queryKey: queryKeys.machineInventory(id),
    queryFn: () => getMachineInventory(id),
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}

export function useRequestScan(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => requestScan(id),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.machineInventory(id) }),
  })
}

export function useFleetSearch(workspaceId: string | null, filter: SearchFilter) {
  return useQuery({
    queryKey: queryKeys.fleetSearch(workspaceId ?? '', {
      q: filter.q,
      kind: filter.kind,
      version: filter.version,
      page: filter.page,
    }),
    queryFn: () =>
      searchFleet(workspaceId ?? '', {
        q: filter.q.trim(),
        kind: filter.kind,
        version: filter.version,
        page: filter.page,
      }),
    enabled: workspaceId !== null && filter.q.trim() !== '',
    placeholderData: keepPreviousData,
    retry: false,
  })
}
