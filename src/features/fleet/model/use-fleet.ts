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
import { MACHINE_LOOKUP_PAGE, resolveMachines } from './machines-by-ids'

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

export function useWorkspaceMachines(
  workspaceId: string | null,
  refetchMs: number | false = false,
) {
  const params = { limit: 200, offset: 0 }
  return useQuery({
    queryKey: queryKeys.fleet(workspaceId ?? '', params),
    queryFn: () => getMachines(workspaceId ?? '', params),
    enabled: workspaceId !== null,
    refetchInterval: refetchMs,
  })
}

export function useMachine(
  id: string,
  refetchMs: (machine: Machine | undefined) => number | false = () => REFRESH_MS,
) {
  return useQuery({
    queryKey: queryKeys.fleetMachine(id),
    queryFn: () => getMachine(id),
    retry: false,
    refetchInterval: (query) => refetchMs(query.state.data),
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

export function useMachinesByIds(workspaceId: string | undefined, ids: readonly string[]) {
  return useQuery({
    queryKey: queryKeys.fleetByIds(workspaceId ?? '', [...ids].sort()),
    queryFn: () =>
      resolveMachines(
        ids,
        (page) =>
          getMachines(workspaceId ?? '', {
            limit: MACHINE_LOOKUP_PAGE,
            offset: page * MACHINE_LOOKUP_PAGE,
          }),
        MACHINE_LOOKUP_PAGE,
      ),
    enabled: workspaceId !== undefined && ids.length > 0,
    staleTime: 60_000,
  })
}

export function useMachinesBySelector(
  workspaceId: string | undefined,
  selector: string,
  limit: number,
) {
  const params = { limit, offset: 0, selector }
  return useQuery({
    queryKey: queryKeys.fleet(workspaceId ?? '', params),
    queryFn: () => getMachines(workspaceId ?? '', params),
    enabled: workspaceId !== undefined,
    refetchInterval: REFRESH_MS,
  })
}
