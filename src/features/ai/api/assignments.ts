import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'
import type { ProviderKind } from './providers'

export const TRANSCRIBING_KINDS: readonly ProviderKind[] = ['openai', 'openai_compatible']

export const CONFIGURABLE_PURPOSES = [
  'generate',
  'explain',
  'analyze',
  'agent',
  'transcribe',
] as const

export type Purpose = (typeof CONFIGURABLE_PURPOSES)[number]

export type Assignment = {
  purpose: Purpose
  provider_id: string
  provider_name: string
  kind: ProviderKind
  model: string
  max_output_tokens: number
  input_usd_per_mtok: string | null
  output_usd_per_mtok: string | null
  usd_per_minute: string | null
  updated_at: string
}

export type Route = {
  purpose: Purpose
  source: 'workspace' | 'platform' | 'none'
  provider_kind: ProviderKind | null
  provider_name: string | null
  model: string | null
  usable: boolean
}

export type NewAssignment = {
  provider_id: string
  model: string
  max_output_tokens?: number
  input_usd_per_mtok?: string
  output_usd_per_mtok?: string
  usd_per_minute?: string
}

export function getAssignments(workspaceId: string): Promise<{ items: Assignment[] }> {
  return apiJson<{ items: Assignment[] }>({
    path: apiPaths.aiAssignments(workspaceId),
    auth: 'required',
  })
}

export function putAssignment(
  workspaceId: string,
  purpose: Purpose,
  body: NewAssignment,
): Promise<Assignment> {
  return apiJson<Assignment>({
    path: apiPaths.aiAssignment(workspaceId, purpose),
    method: 'PUT',
    body,
    auth: 'required',
  })
}

export function deleteAssignment(workspaceId: string, purpose: Purpose): Promise<void> {
  return apiVoid({
    path: apiPaths.aiAssignment(workspaceId, purpose),
    method: 'DELETE',
    auth: 'required',
  })
}

export function getRoutes(workspaceId: string): Promise<{ items: Route[] }> {
  return apiJson<{ items: Route[] }>({ path: apiPaths.aiRoutes(workspaceId), auth: 'required' })
}
