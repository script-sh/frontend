import { apiPaths, type JobListParams } from '@/shared/config/api-paths'
import { apiJson, apiText, apiVoid } from '@/shared/lib/http/client'

export type VersionedKind = 'apply' | 'check'
export type JobKind = VersionedKind | 'inspect' | 'reboot'
export type JobState =
  | 'queued'
  | 'running'
  | 'awaiting_reboot'
  | 'finished'
  | 'cancelled'
  | 'expired'
export type JobOutcome = 'ok' | 'failed' | 'clean' | 'drift'
export type StepStatus = 'ok' | 'changed' | 'ran' | 'drift' | 'unchecked' | 'failed'
export type SkipReason = 'revoked' | 'out_of_scope' | 'no_job_channel' | 'agent_too_old'

export type StepResult = { index: number; status: StepStatus; seconds: number }

export type Job = {
  id: string
  dispatch_id: string
  machine: { id: string; name: string }
  playbook_id: string | null
  version_id: string | null
  version_number: number | null
  kind: JobKind
  state: JobState
  outcome: JobOutcome | null
  error: string | null
  attempt: number
  exit_code: number | null
  created_at: string
  expires_at: string
  started_at: string | null
  finished_at: string | null
  requested_by: { id: number; username: string | null } | null
  requested_by_operator: { id: string; name: string } | null
  change_request_id: string | null
  steps: StepResult[] | null
  steps_rejected: number
  steps_reported: boolean
  has_log: boolean
  params: Record<string, unknown> | null
  has_result: boolean
}

export type JobPage = { items: Job[]; total: number }

export type DispatchTarget = { machine_ids: string[] } | { selector: string }

export type Dispatched = {
  dispatch_id: string
  jobs: { id: string; machine_id: string; machine_name: string }[]
  skipped: { machine_id: string; machine_name: string; reason: SkipReason }[]
}

export function dispatchJobs(
  versionId: string,
  kind: VersionedKind,
  target: DispatchTarget,
): Promise<Dispatched> {
  return apiJson<Dispatched>({
    path: apiPaths.versionJobs(versionId),
    method: 'POST',
    body: { kind, ...target },
    auth: 'required',
  })
}

export function getPlaybookJobs(playbookId: string, params: JobListParams): Promise<JobPage> {
  return apiJson<JobPage>({ path: apiPaths.playbookJobs(playbookId, params), auth: 'required' })
}

export function getMachineJobs(machineId: string, params: JobListParams): Promise<JobPage> {
  return apiJson<JobPage>({ path: apiPaths.machineJobs(machineId, params), auth: 'required' })
}

export function getJob(jobId: string): Promise<Job> {
  return apiJson<Job>({ path: apiPaths.job(jobId), auth: 'required' })
}

export function getJobLog(jobId: string): Promise<string> {
  return apiText({ path: apiPaths.jobLog(jobId), auth: 'required' })
}

export function cancelJob(jobId: string): Promise<void> {
  return apiVoid({ path: apiPaths.jobCancel(jobId), method: 'POST', auth: 'required' })
}
