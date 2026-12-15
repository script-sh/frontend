'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  type Attribution,
  getChangesCalendar,
  getFleetChanges,
  getMachineChanges,
} from '../api/changes'

const REFRESH_MS = 60_000
const CALENDAR_DAYS = 365

export function useMachineChanges(machineId: string, attribution: Attribution | null) {
  return useInfiniteQuery({
    queryKey: queryKeys.machineChanges(machineId, attribution),
    queryFn: ({ pageParam }) =>
      getMachineChanges(machineId, {
        cursor: pageParam,
        attribution: attribution ?? undefined,
      }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}

export function useFleetChanges(workspaceId: string | null, attribution: Attribution | null) {
  return useInfiniteQuery({
    queryKey: queryKeys.workspaceChanges(workspaceId ?? '', attribution),
    queryFn: ({ pageParam }) =>
      getFleetChanges(workspaceId ?? '', {
        cursor: pageParam,
        attribution: attribution ?? undefined,
      }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled: workspaceId !== null,
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}

export function useChangesCalendar(workspaceId: string | null) {
  return useQuery({
    queryKey: queryKeys.changesCalendar(workspaceId ?? ''),
    queryFn: () => getChangesCalendar(workspaceId ?? '', CALENDAR_DAYS),
    enabled: workspaceId !== null,
    refetchInterval: REFRESH_MS,
    retry: false,
  })
}
