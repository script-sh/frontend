import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export type MachineToken = {
  id: number
  name: string
  prefix: string
  all_playbooks: boolean
  playbooks: { id: string; title: string }[]
  created_by: string | null
  created_at: string
  expires_at: string | null
  last_used_at: string | null
  revoked_at: string | null
  enroll_until: string | null
  enrollments_left: number | null
  purpose: 'manual' | 'onboarding'
}

export type CreatedMachineToken = MachineToken & { token: string }

export type MachineTokenRequest = {
  name: string
  playbook_ids?: string[]
  expires_in_days?: number
}

export type PlaybookChoice = { id: string; title: string }

export const SCOPE_CHOICES_LIMIT = 100

export function getMachineTokens(workspaceId: string): Promise<{ items: MachineToken[] }> {
  return apiJson<{ items: MachineToken[] }>({
    path: apiPaths.workspaceMachineTokens(workspaceId),
    auth: 'required',
  })
}

export function postMachineToken(
  workspaceId: string,
  body: MachineTokenRequest,
): Promise<CreatedMachineToken> {
  return apiJson<CreatedMachineToken>({
    path: apiPaths.workspaceMachineTokens(workspaceId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function postOnboardingToken(workspaceId: string): Promise<CreatedMachineToken> {
  return apiJson<CreatedMachineToken>({
    path: apiPaths.workspaceOnboardingToken(workspaceId),
    method: 'POST',
    auth: 'required',
  })
}

export function deleteMachineToken(workspaceId: string, tokenId: number): Promise<void> {
  return apiVoid({
    path: apiPaths.workspaceMachineToken(workspaceId, tokenId),
    method: 'DELETE',
    auth: 'required',
  })
}

export function getPlaybookChoices(workspaceId: string): Promise<{ items: PlaybookChoice[] }> {
  return apiJson<{ items: PlaybookChoice[] }>({
    path: apiPaths.playbookList({ limit: SCOPE_CHOICES_LIMIT, offset: 0, workspace: workspaceId }),
    auth: 'required',
  })
}
