import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export type DenyKind = 'module' | 'package' | 'command'
export type AnalysisGate = 'off' | 'high' | 'critical'

export type DenyRule = { kind: DenyKind; value: string }

export type WorkspacePolicy = {
  denylist: DenyRule[]
  analysis_gate: AnalysisGate
  four_eyes: boolean
}

export type WorkspaceIpRule = {
  id: number
  mode: 'allow' | 'deny'
  cidr: string
  created_at: string
}

export type ActivityEntry = {
  id: number
  action: string
  actor: string | null
  details: Record<string, unknown>
  created_at: string
}

export const ACTIVITY_PAGE = 25

export function getPolicy(workspaceId: string): Promise<WorkspacePolicy> {
  return apiJson<WorkspacePolicy>({ path: apiPaths.workspacePolicy(workspaceId), auth: 'required' })
}

export function putPolicy(workspaceId: string, policy: WorkspacePolicy): Promise<WorkspacePolicy> {
  return apiJson<WorkspacePolicy>({
    path: apiPaths.workspacePolicy(workspaceId),
    method: 'PUT',
    body: policy,
    auth: 'required',
  })
}

export function getWorkspaceIpRules(workspaceId: string): Promise<{ items: WorkspaceIpRule[] }> {
  return apiJson<{ items: WorkspaceIpRule[] }>({
    path: apiPaths.workspaceIpRules(workspaceId),
    auth: 'required',
  })
}

export function postWorkspaceIpRule(
  workspaceId: string,
  body: { mode: 'allow' | 'deny'; cidr: string },
): Promise<WorkspaceIpRule> {
  return apiJson<WorkspaceIpRule>({
    path: apiPaths.workspaceIpRules(workspaceId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function deleteWorkspaceIpRule(workspaceId: string, ruleId: number): Promise<void> {
  return apiVoid({
    path: apiPaths.workspaceIpRule(workspaceId, ruleId),
    method: 'DELETE',
    auth: 'required',
  })
}

export function getActivity(
  workspaceId: string,
  page: number,
): Promise<{ items: ActivityEntry[]; total: number }> {
  return apiJson<{ items: ActivityEntry[]; total: number }>({
    path: apiPaths.workspaceActivity(workspaceId, {
      limit: ACTIVITY_PAGE,
      offset: page * ACTIVITY_PAGE,
    }),
    auth: 'required',
  })
}

export type PendingVersion = {
  version_id: string
  playbook_id: string
  playbook_title: string
  version_number: number
  requested_by: string | null
  requested_at: string
}

export function getPendingApprovals(workspaceId: string): Promise<{ items: PendingVersion[] }> {
  return apiJson<{ items: PendingVersion[] }>({
    path: apiPaths.workspaceApprovals(workspaceId),
    auth: 'required',
  })
}
