import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'

export type AssistantState = {
  enabled: boolean
  operator_id: string | null
  usable: boolean
  source: 'workspace' | 'platform' | 'none'
  model: string | null
  allowance: { limit_usd: number; spent_usd: number } | null
}

export function getAssistant(workspaceId: string): Promise<AssistantState> {
  return apiJson<AssistantState>({
    path: apiPaths.workspaceAssistant(workspaceId),
    auth: 'required',
  })
}

export function putAssistant(workspaceId: string, enabled: boolean): Promise<AssistantState> {
  return apiJson<AssistantState>({
    path: apiPaths.workspaceAssistant(workspaceId),
    method: 'PUT',
    body: { enabled },
    auth: 'required',
  })
}
