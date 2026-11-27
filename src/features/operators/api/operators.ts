import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export type Risk = 'read' | 'propose' | 'act'
export type OperatorKind = 'external' | 'assistant'
export type OperatorState = 'active' | 'paused' | 'revoked'

export type Limits = {
  calls_per_minute: number
  max_machines: number
  open_change_requests: number
  checks_per_day: number
}

export type OperatorKey = {
  id: string
  prefix: string
  created_at: string
  last_used_at: string | null
  revoked_at: string | null
}

export type Operator = {
  id: string
  kind: OperatorKind
  name: string
  state: OperatorState
  risk_ceiling: Risk
  capabilities: string[] | null
  selector: Record<string, string> | null
  playbook_ids: string[] | null
  limits: Limits
  created_by: { id: number; username: string | null } | null
  created_at: string
  revoked_at: string | null
  keys: OperatorKey[]
}

export type OperatorList = { items: Operator[]; frozen: boolean }

export type OperatorSettings = {
  name?: string
  risk_ceiling?: Risk
  capabilities?: string[] | null
  selector?: string | null
  playbook_ids?: string[] | null
  limits?: Limits
}

export type CreatedOperator = { operator: Operator; secret: string }
export type CreatedKey = { key: OperatorKey; secret: string }

export type OperatorEvent = {
  id: string
  created_at: string
  capability: string
  risk: Risk | null
  outcome: 'ok' | 'refused' | 'failed'
  code: string | null
  duration_ms: number
  session_id: string | null
}

export type ChatRefusals = { session_id: string; id_not_seen: number }

export type OperatorEventPage = { items: OperatorEvent[]; total: number; chats: ChatRefusals[] }

export type Capability = { name: string; summary: string; risk: Risk }

export const EVENTS_PAGE = 20

export function getOperators(workspaceId: string): Promise<OperatorList> {
  return apiJson<OperatorList>({ path: apiPaths.workspaceOperators(workspaceId), auth: 'required' })
}

export function postOperator(
  workspaceId: string,
  body: OperatorSettings & { name: string },
): Promise<CreatedOperator> {
  return apiJson<CreatedOperator>({
    path: apiPaths.workspaceOperators(workspaceId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function patchOperator(operatorId: string, body: OperatorSettings): Promise<Operator> {
  return apiJson<Operator>({
    path: apiPaths.operator(operatorId),
    method: 'PATCH',
    body,
    auth: 'required',
  })
}

export function pauseOperator(operatorId: string): Promise<Operator> {
  return apiJson<Operator>({
    path: apiPaths.operatorPause(operatorId),
    method: 'POST',
    auth: 'required',
  })
}

export function resumeOperator(operatorId: string): Promise<Operator> {
  return apiJson<Operator>({
    path: apiPaths.operatorResume(operatorId),
    method: 'POST',
    auth: 'required',
  })
}

export function revokeOperator(operatorId: string): Promise<void> {
  return apiVoid({ path: apiPaths.operator(operatorId), method: 'DELETE', auth: 'required' })
}

export function postOperatorKey(operatorId: string): Promise<CreatedKey> {
  return apiJson<CreatedKey>({
    path: apiPaths.operatorKeys(operatorId),
    method: 'POST',
    auth: 'required',
  })
}

export function revokeOperatorKey(operatorId: string, keyId: string): Promise<void> {
  return apiVoid({
    path: apiPaths.operatorKey(operatorId, keyId),
    method: 'DELETE',
    auth: 'required',
  })
}

export function getOperatorEvents(operatorId: string, page: number): Promise<OperatorEventPage> {
  return apiJson<OperatorEventPage>({
    path: apiPaths.operatorEvents(operatorId, {
      limit: EVENTS_PAGE,
      offset: (page - 1) * EVENTS_PAGE,
    }),
    auth: 'required',
  })
}

export function putFrozen(workspaceId: string, frozen: boolean): Promise<void> {
  return apiVoid({
    path: apiPaths.workspaceOperatorsFrozen(workspaceId),
    method: 'PUT',
    body: { frozen },
    auth: 'required',
  })
}

export function getCapabilities(): Promise<Capability[]> {
  return apiJson<Capability[]>({ path: apiPaths.capabilities, auth: 'required' })
}

export type PlaybookChoice = { id: string; title: string }

export function getPlaybookChoices(workspaceId: string): Promise<{ items: PlaybookChoice[] }> {
  return apiJson<{ items: PlaybookChoice[] }>({
    path: apiPaths.playbookList({ limit: 100, offset: 0, workspace: workspaceId }),
    auth: 'required',
  })
}
