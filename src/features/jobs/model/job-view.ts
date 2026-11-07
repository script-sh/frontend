import type { Job, JobKind, StepStatus } from '../api/jobs'

export type Tone = 'neutral' | 'success' | 'attention' | 'danger' | 'accent'

export type JobBadge = { tone: Tone; key: string }

export function jobBadge(job: Pick<Job, 'state' | 'outcome'>): JobBadge {
  if (job.state !== 'finished' || job.outcome === null) {
    const tone: Tone =
      job.state === 'running' ? 'accent' : job.state === 'expired' ? 'attention' : 'neutral'
    return { tone, key: `state.${job.state}` }
  }
  const tone: Tone =
    job.outcome === 'failed' ? 'danger' : job.outcome === 'drift' ? 'attention' : 'success'
  return { tone, key: `outcome.${job.outcome}` }
}

const STEP_TONE: Record<StepStatus, Tone> = {
  ok: 'neutral',
  changed: 'accent',
  ran: 'neutral',
  drift: 'attention',
  unchecked: 'neutral',
  failed: 'danger',
}

export function stepTone(status: StepStatus): Tone {
  return STEP_TONE[status]
}

export function isLive(jobs: readonly Pick<Job, 'state'>[]): boolean {
  return jobs.some((job) => job.state === 'queued' || job.state === 'running')
}

const KNOWN_ERRORS: Record<string, string> = {
  superseded: 'error.superseded',
  'machine revoked': 'error.machineRevoked',
  'the machine stopped reporting': 'error.stoppedReporting',
}

export function jobErrorKey(error: string | null): string | null {
  if (error === null) return null
  return KNOWN_ERRORS[error] ?? null
}

export function permissionFor(kind: JobKind): 'manage' | 'edit' {
  return kind === 'apply' ? 'manage' : 'edit'
}

export type SummaryPart = { key: 'changed' | 'ran' | 'drift' | 'failed'; count: number }

const SUMMARY_ORDER: readonly SummaryPart['key'][] = ['failed', 'drift', 'changed', 'ran']

export function stepSummary(steps: readonly { status: StepStatus }[]): SummaryPart[] {
  return SUMMARY_ORDER.map((key) => ({
    key,
    count: steps.filter((step) => step.status === key).length,
  })).filter((part) => part.count > 0)
}

const DISPATCH_ERRORS = new Set([
  'no_machines',
  'unknown_machines',
  'version_revoked',
  'version_rejected',
  'awaiting_approval',
  'version_not_compiled',
  'check_unsupported',
  'concurrent_dispatch',
  'invalid_labels',
])

export function dispatchErrorKey(code: string): string | null {
  return DISPATCH_ERRORS.has(code) ? `dispatchErrors.${code}` : null
}

export type RequesterView =
  | { kind: 'person'; name: string }
  | { kind: 'operator'; name: string; requestId: string | null }

export function requesterOf(
  job: Pick<Job, 'requested_by' | 'requested_by_operator' | 'change_request_id'>,
): RequesterView | null {
  if (job.requested_by_operator !== null) {
    return {
      kind: 'operator',
      name: job.requested_by_operator.name,
      requestId: job.change_request_id,
    }
  }
  if (job.requested_by !== null) {
    return { kind: 'person', name: job.requested_by.username ?? `#${job.requested_by.id}` }
  }
  return null
}
