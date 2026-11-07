import type { StepContextJson, StepResponse } from '@/features/playbooks'
import { apiPaths } from '@/shared/config/api-paths'
import { ApiError } from '@/shared/lib/http/api-error'
import { apiJson } from '@/shared/lib/http/client'

export type RequestState = 'pending' | 'approved' | 'rejected' | 'withdrawn' | 'superseded'
export type RolloutState = 'none' | 'waiting' | 'dispatched' | 'cancelled' | 'failed'

export type SkippedMachine = { machine_id: string; reason: string }

export type ChangeRequest = {
  id: string
  workspace_id: string
  operator: { id: string; name: string }
  kind: 'change' | 'create'
  title: string | null
  playbook_id: string | null
  playbook_title: string
  base_version_id: string | null
  restored_from_version_id: string | null
  rationale: string
  state: RequestState
  superseded_by: string | null
  decided_by: { id: number; username: string | null } | null
  decided_at: string | null
  reason: string | null
  version_id: string | null
  targets: string[]
  rollout: { kind: 'apply'; machine_ids: string[]; skipped: SkippedMachine[] } | null
  rollout_state: RolloutState
  rollout_reason: string | null
  dispatch_id: string | null
  created_at: string
}

export type ChangeRequestPage = { items: ChangeRequest[]; total: number }

export type RequestJob = {
  job_id: string
  machine_id: string
  machine_name: string
  state: 'queued' | 'running' | 'finished' | 'cancelled' | 'expired'
  outcome: 'ok' | 'failed' | 'clean' | 'drift' | null
  error: string | null
  steps: { index: number; status: string; seconds: number }[] | null
}

type WireStep = {
  index: number
  hash_id: string
  payload: StepResponse['payload']
  context: StepContextJson | null
}

type WireDetail = ChangeRequest & {
  context: StepContextJson | null
  base_targets: string[] | null
  base_context: StepContextJson | null
  base_steps: WireStep[] | null
  proposed_steps: WireStep[]
  jobs: RequestJob[]
}

export type ChangeRequestDetail = ChangeRequest & {
  context: StepContextJson | null
  baseTargets: string[] | null
  baseContext: StepContextJson
  baseSteps: StepResponse[] | null
  proposedSteps: StepResponse[]
  jobs: RequestJob[]
}

export const REQUESTS_PAGE = 20

function step(wire: WireStep): StepResponse {
  return {
    index: wire.index,
    hash_id: wire.hash_id,
    payload: wire.payload,
    context: wire.context ?? {},
  }
}

export function fromWire(wire: WireDetail): ChangeRequestDetail {
  const { base_targets, base_context, base_steps, proposed_steps, ...rest } = wire
  return {
    ...rest,
    baseTargets: base_targets,
    baseContext: base_context ?? {},
    baseSteps: base_steps === null ? null : base_steps.map(step),
    proposedSteps: proposed_steps.map(step),
  }
}

export function getChangeRequests(
  workspaceId: string,
  state: RequestState | undefined,
  page: number,
): Promise<ChangeRequestPage> {
  return apiJson<ChangeRequestPage>({
    path: apiPaths.workspaceChangeRequests(workspaceId, {
      state,
      limit: REQUESTS_PAGE,
      offset: (page - 1) * REQUESTS_PAGE,
    }),
    auth: 'required',
  })
}

export function getPendingCount(workspaceId: string): Promise<number> {
  return apiJson<ChangeRequestPage>({
    path: apiPaths.workspaceChangeRequests(workspaceId, { state: 'pending', limit: 1, offset: 0 }),
    auth: 'required',
  }).then((page) => page.total)
}

export async function getChangeRequest(id: string): Promise<ChangeRequestDetail> {
  return fromWire(await apiJson<WireDetail>({ path: apiPaths.changeRequest(id), auth: 'required' }))
}

export async function decideChangeRequest(
  id: string,
  decision: 'approve' | 'reject',
  reason: string,
): Promise<ChangeRequestDetail> {
  const note = reason.trim()
  return fromWire(
    await apiJson<WireDetail>({
      path:
        decision === 'approve'
          ? apiPaths.changeRequestApprove(id)
          : apiPaths.changeRequestReject(id),
      method: 'POST',
      body: note === '' ? {} : { reason: note },
      auth: 'required',
    }),
  )
}

export type VersionWait = { awaitingApproval: boolean; versionNumber: number }

export async function getVersionWait(versionId: string): Promise<VersionWait> {
  const [version, approval] = await Promise.all([
    apiJson<{ version_number: number }>({ path: apiPaths.version(versionId), auth: 'required' }),
    apiJson<{ state: string }>({
      path: apiPaths.versionApproval(versionId),
      auth: 'required',
    }).catch((error: unknown) => {
      if (ApiError.is(error) && error.status === 404) return null
      throw error
    }),
  ])
  return {
    awaitingApproval: approval !== null && approval.state === 'pending',
    versionNumber: version.version_number,
  }
}

export function getMachineNamePage(
  workspaceId: string,
  page: number,
): Promise<{ items: { id: string; name: string }[]; total: number }> {
  return apiJson<{ items: { id: string; name: string }[]; total: number }>({
    path: apiPaths.workspaceMachines(workspaceId, {
      limit: MACHINE_PAGE,
      offset: page * MACHINE_PAGE,
    }),
    auth: 'required',
  })
}

export const MACHINE_PAGE = 200
