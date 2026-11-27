import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { ProviderKind } from './providers'

export type Budget = {
  monthly_usd: string | null
  daily_usd: string | null
  spent_month_usd: string
  spent_today_usd: string
  held_usd: string
}

export type BudgetChange = { monthly_usd: string | null; daily_usd: string | null }

export type UsageRow = {
  purpose: 'generate' | 'explain' | 'analyze' | 'agent' | 'test' | 'transcribe'
  source: 'workspace' | 'platform'
  provider_id: string | null
  provider_kind: ProviderKind | null
  model: string
  calls: number
  input_tokens: number
  output_tokens: number
  cost_usd: string | null
  unknown_cost_calls: number
  audio_seconds: number
}

export type PersonUsage = {
  user_id: number
  username: string | null
  calls: number
  cost_usd: string
  unknown_cost_calls: number
}

export type Usage = { items: UsageRow[]; total_cost_usd: string; people: PersonUsage[] }

export type PersonLimit = { daily_usd: string }

export const USAGE_DAYS = 30

export function getBudget(workspaceId: string): Promise<Budget> {
  return apiJson<Budget>({ path: apiPaths.aiBudget(workspaceId), auth: 'required' })
}

export function putBudget(workspaceId: string, body: BudgetChange): Promise<Budget> {
  return apiJson<Budget>({
    path: apiPaths.aiBudget(workspaceId),
    method: 'PUT',
    body,
    auth: 'required',
  })
}

export function getUsage(workspaceId: string): Promise<Usage> {
  return apiJson<Usage>({ path: apiPaths.aiUsage(workspaceId, USAGE_DAYS), auth: 'required' })
}

export function getPersonLimit(workspaceId: string): Promise<PersonLimit> {
  return apiJson<PersonLimit>({ path: apiPaths.aiPersonLimit(workspaceId), auth: 'required' })
}

export function putPersonLimit(workspaceId: string, body: PersonLimit): Promise<PersonLimit> {
  return apiJson<PersonLimit>({
    path: apiPaths.aiPersonLimit(workspaceId),
    method: 'PUT',
    body,
    auth: 'required',
  })
}
