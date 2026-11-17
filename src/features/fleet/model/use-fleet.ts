'use client'

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  deleteMachine,
  getMachine,
  getMachines,
  getPlaybookTitle,
  type Machine,
  type MachineChange,
  patchMachine,
} from '../api/fleet'
import { FLEET_PAGE_SIZE, type FleetFilter } from './fleet-filter'

const REFRESH_MS = 30_000

export function useMachines(workspaceId: string | null, filter: FleetFilter) {
  const params = {
    limit: FLEET_PAGE_SIZE,
    offset: (filter.page - 1) * FLEET_PAGE_SIZE,
    q: filter.q,
    selector: filter.selector,
    status: filter.status,
    playbook_id: filter.playbook,
  }
  return useQuery({
    queryKey: queryKeys.fleet(workspaceId ?? '', params),
    queryFn: () => getMachines(workspaceId ?? '', params),
    enabled: workspaceId !== null,
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  })
}

export function useFilterPlaybook(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.fleetPlaybook(id ?? ''),
    queryFn: () => getPlaybookTitle(id ?? ''),
    enabled: id !== undefined,
    retry: false,
  })
}

export function useWorkspaceMachines(workspaceId: string | null) {
  const params = { limit: 200, offset: 0 }
  return useQuery({
    queryKey: queryKeys.fleet(workspaceId ?? '', params),
    queryFn: () => getMachines(workspaceId ?? '', params),
    enabled: workspaceId !== null,
  })
}

export function useMachine(id: string) {
  return useQuery({
    queryKey: queryKeys.fleetMachine(id),
    queryFn: () => getMachine(id),
    retry: false,
    refetchInterval: REFRESH_MS,
  })
}

export function useChangeMachine(id: string) {
  const queryClient = useQueryClient()
  return useMutation<Machine, ApiError, MachineChange>({
    mutationFn: (change) => patchMachine(id, change),
    onSuccess: (machine) => {
      queryClient.setQueryData(queryKeys.fleetMachine(id), machine)
      void queryClient.invalidateQueries({ queryKey: ['fleet'] })
    },
  })
}

export function useRevokeMachine(id: string) {
  const queryClient = useQueryClient()
  return useMutation<void, ApiError, void>({
    mutationFn: () => deleteMachine(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.fleetMachine(id) })
      void queryClient.invalidateQueries({ queryKey: ['fleet'] })
    },
  })
}
