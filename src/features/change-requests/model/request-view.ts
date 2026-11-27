import { diffParts, type VersionDiff } from '@/features/playbooks'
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

export function changesOf(detail: ChangeRequestDetail): VersionDiff {
  const baseTargets = detail.baseTargets ?? detail.targets
  return diffParts(
    { steps: detail.baseSteps ?? [], targets: baseTargets, context: detail.baseContext },
    {
      steps: detail.proposedSteps,
      targets: detail.targets,
      context: detail.context ?? detail.baseContext,
    },
  )
}

export function exceedsInlineDiff(
  detail: Pick<ChangeRequestDetail, 'baseSteps' | 'proposedSteps'>,
): boolean {
  const larger = Math.max(detail.baseSteps?.length ?? 0, detail.proposedSteps.length)
  return larger > DIFF_SUMMARY_OVER
}

export function canDecideInCard(manages: boolean, detail: ChangeRequestDetail): boolean {
  return canDecide(manages, detail) && !exceedsInlineDiff(detail)
}

export function phraseMatches(typed: string, phrase: string): boolean {
  return typed.trim() === phrase.trim()
}
