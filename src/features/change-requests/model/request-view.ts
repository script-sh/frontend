import type { ChangeRequest, ChangeRequestDetail, RequestJob } from '../api/change-requests'

export const ROLLOUT_REASONS = {
  'version revoked': 'versionRevoked',
  'version rejected': 'versionRejected',
  'version superseded': 'versionSuperseded',
  'playbook moved': 'playbookMoved',
  'operators frozen': 'operatorsFrozen',
  'operator paused': 'operatorPaused',
  'operator revoked': 'operatorRevoked',
  'out of scope': 'outOfScope',
  'no machine could take it': 'noMachine',
  'nothing to roll out': 'nothingToRollOut',
} as const

export const SKIP_REASONS = {
  out_of_scope: 'outOfScope',
  revoked: 'revoked',
  no_job_channel: 'noJobChannel',
  already_queued: 'alreadyQueued',
} as const

export type Labelled = { key: string } | { text: string }

function labelled(table: Record<string, string>, prefix: string, value: string): Labelled {
  const key = table[value]
  return key === undefined ? { text: value } : { key: `${prefix}.${key}` }
}

export function rolloutReason(reason: string): Labelled {
  return labelled(ROLLOUT_REASONS, 'changeRequests.rolloutReasons', reason)
}

export function skipReason(reason: string): Labelled {
  return labelled(SKIP_REASONS, 'changeRequests.skipReasons', reason)
}

export const RATIONALE_PREVIEW = 140

export function rationalePreview(rationale: string): string {
  const first = rationale.split('\n').find((line) => line.trim() !== '') ?? ''
  const trimmed = first.trim()
  return trimmed.length > RATIONALE_PREVIEW
    ? `${trimmed.slice(0, RATIONALE_PREVIEW - 1)}…`
    : trimmed
}

export function canDecide(manages: boolean, request: Pick<ChangeRequest, 'state'>): boolean {
  return manages && request.state === 'pending'
}

const FAST = 3000
const SLOW = 30000

export function pollInterval(
  detail: Pick<ChangeRequestDetail, 'rollout_state'> & { jobs: Pick<RequestJob, 'state'>[] },
  awaitingSecondAdmin: boolean,
): number | false {
  if (detail.jobs.some((job) => job.state === 'queued' || job.state === 'running')) return FAST
  if (detail.rollout_state !== 'waiting') return false
  return awaitingSecondAdmin ? SLOW : FAST
}

export const DIFF_SUMMARY_OVER = 30
