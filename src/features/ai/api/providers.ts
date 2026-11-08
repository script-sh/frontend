import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export const PROVIDER_KINDS = ['openrouter', 'openai', 'anthropic', 'openai_compatible'] as const

export type ProviderKind = (typeof PROVIDER_KINDS)[number]
export type ProviderStatus = 'ok' | 'unfunded' | 'invalid' | 'down'
export type TestOutcome =
  | 'ok'
  | 'insufficient_funds'
  | 'invalid_key'
  | 'rate_limited'
  | 'provider_down'
  | 'model_rejected'
  | 'no_structured_output'

export type Provider = {
  id: string
  kind: ProviderKind
  funding: 'byok'
  name: string
  base_url: string | null
  key_hint: string
  status: ProviderStatus
  last_error: string | null
  last_error_at: string | null
  last_used_at: string | null
  last_tested_at: string | null
  disabled: boolean
  created_by: string | null
  created_at: string
}

export type NewProvider = {
  kind: ProviderKind
  name: string
  api_key: string
  base_url?: string
}

export type ProviderChange = {
  name?: string
  api_key?: string
  base_url?: string
  disabled?: boolean
}

export type TestResult = {
  ok: boolean
  outcome: TestOutcome
  latency_ms: number
  reply: string | null
  cost_usd: string | null
  balance_usd: string | null
  status: ProviderStatus
}

export function getProviders(workspaceId: string): Promise<{ items: Provider[] }> {
  return apiJson<{ items: Provider[] }>({
    path: apiPaths.aiProviders(workspaceId),
    auth: 'required',
  })
}

export function postProvider(workspaceId: string, body: NewProvider): Promise<Provider> {
  return apiJson<Provider>({
    path: apiPaths.aiProviders(workspaceId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function patchProvider(
  workspaceId: string,
  providerId: string,
  body: ProviderChange,
): Promise<Provider> {
  return apiJson<Provider>({
    path: apiPaths.aiProvider(workspaceId, providerId),
    method: 'PATCH',
    body,
    auth: 'required',
  })
}

export function deleteProvider(workspaceId: string, providerId: string): Promise<void> {
  return apiVoid({
    path: apiPaths.aiProvider(workspaceId, providerId),
    method: 'DELETE',
    auth: 'required',
  })
}

export function postProviderTest(
  workspaceId: string,
  providerId: string,
  model: string,
): Promise<TestResult> {
  return apiJson<TestResult>({
    path: apiPaths.aiProviderTest(workspaceId, providerId),
    method: 'POST',
    body: { model },
    auth: 'required',
  })
}
