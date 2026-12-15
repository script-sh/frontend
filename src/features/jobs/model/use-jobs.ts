'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import {
  cancelJob,
  type Dispatched,
  type DispatchTarget,
  dispatchJobs,
  getJob,
  getJobLog,
  getMachineJobs,
  getPlaybookJobs,
  type Job,
  type JobPage,
  type VersionedKind,
} from '../api/jobs'
import { isLive } from './job-view'

const LIVE_REFRESH_MS = 3_000
const IDLE_REFRESH_MS = 30_000

export const JOB_IDS_LIMIT = 10

export type JobSource =
  | { playbookId: string; dispatchId?: string | undefined }
  | { machineId: string }
  | { jobIds: readonly string[] }

export async function getJobsByIds(
  jobIds: readonly string[],
  fetchJob: (id: string) => Promise<Job> = getJob,
): Promise<JobPage> {
  const wanted = jobIds.slice(0, JOB_IDS_LIMIT)
  const results = await Promise.allSettled(wanted.map((id) => fetchJob(id)))
  const items = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
  const failure = results.find((result) => result.status === 'rejected')
  if (items.length === 0 && failure !== undefined) throw failure.reason
  return { items, total: items.length + jobIds.length - wanted.length }
}

function queryFor(source: JobSource, limit: number) {
  if ('jobIds' in source) {
    return {
      key: queryKeys.jobsByIds(source.jobIds.slice(0, JOB_IDS_LIMIT)),
      fetch: () => getJobsByIds(source.jobIds),
    }
  }
  if ('machineId' in source) {
    return {
      key: queryKeys.machineJobs(source.machineId, limit),
      fetch: () => getMachineJobs(source.machineId, { limit }),
    }
  }
  return {
    key: queryKeys.playbookJobs(source.playbookId, source.dispatchId ?? null, limit),
    fetch: () => getPlaybookJobs(source.playbookId, { limit, dispatchId: source.dispatchId }),
  }
}

function refreshFor(page: JobPage | undefined): number {
  return page !== undefined && isLive(page.items) ? LIVE_REFRESH_MS : IDLE_REFRESH_MS
}

export function useJobs(source: JobSource, limit: number) {
  const { key, fetch } = queryFor(source, limit)
  return useQuery({
    queryKey: key,
    queryFn: fetch,
    refetchInterval: (query) => refreshFor(query.state.data),
  })
}

export function useDispatch(versionId: string) {
  const queryClient = useQueryClient()
  return useMutation<Dispatched, ApiError, { kind: VersionedKind; target: DispatchTarget }>({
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
