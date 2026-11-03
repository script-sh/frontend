'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  cancelJob,
  type Dispatched,
  type DispatchTarget,
  dispatchJobs,
  getJobLog,
  getMachineJobs,
  getPlaybookJobs,
  type JobKind,
  type JobPage,
} from '../api/jobs'
import { isLive } from './job-view'

const LIVE_REFRESH_MS = 3_000
const IDLE_REFRESH_MS = 30_000

export type JobSource =
  | { playbookId: string; dispatchId?: string | undefined }
  | { machineId: string }

function refreshFor(page: JobPage | undefined): number {
  return page !== undefined && isLive(page.items) ? LIVE_REFRESH_MS : IDLE_REFRESH_MS
}

export function useJobs(source: JobSource, limit: number) {
  const key =
    'machineId' in source
      ? queryKeys.machineJobs(source.machineId, limit)
      : queryKeys.playbookJobs(source.playbookId, source.dispatchId ?? null, limit)
  return useQuery({
    queryKey: key,
    queryFn: () =>
      'machineId' in source
        ? getMachineJobs(source.machineId, { limit })
        : getPlaybookJobs(source.playbookId, { limit, dispatchId: source.dispatchId }),
    refetchInterval: (query) => refreshFor(query.state.data),
  })
}

export function useDispatch(versionId: string) {
  const queryClient = useQueryClient()
  return useMutation<Dispatched, ApiError, { kind: JobKind; target: DispatchTarget }>({
    mutationFn: ({ kind, target }) => dispatchJobs(versionId, kind, target),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['jobs'] })
    },
  })
}

export function useCancelJob() {
  const queryClient = useQueryClient()
  return useMutation<void, ApiError, string>({
    mutationFn: cancelJob,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['jobs'] })
    },
  })
}

export function useJobLog(jobId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.jobLog(jobId),
    queryFn: () => getJobLog(jobId),
    enabled,
    retry: false,
  })
}
