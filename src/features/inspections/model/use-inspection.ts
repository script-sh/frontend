'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  getInspection,
  type InspectionName,
  type InspectionParams,
  requestInspection,
} from '../api/inspections'

const POLL_MS = 2_000

export function useRunInspection(machineId: string) {
  return useMutation({
    mutationFn: (request: { inspection: InspectionName; params: InspectionParams }) =>
      requestInspection(machineId, request.inspection, request.params),
  })
}

export function useInspection(jobId: string | null) {
  return useQuery({
    queryKey: queryKeys.inspection(jobId ?? ''),
    queryFn: () => getInspection(jobId ?? ''),
    enabled: jobId !== null,
    refetchInterval: (query) => {
      const state = query.state.data?.job.state
      return state === undefined || state === 'queued' || state === 'running' ? POLL_MS : false
    },
    retry: false,
  })
}
