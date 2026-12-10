import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'
import type { ProviderKind } from './providers'

export type Effort = 'low' | 'medium' | 'high'

export type UnavailableReason = 'missing' | 'no_tools' | 'provider' | 'price'

export type ChatModel = {
  id: string
  source: 'platform' | 'workspace'
  provider_id: string | null
  provider_name: string | null
  provider_kind: ProviderKind | null
  model: string | null
  name: string | null
  label: string | null
  is_default: boolean
  efforts: Effort[]
  context_window: number | null
  input_usd_per_mtok: string | null
  output_usd_per_mtok: string | null
  price_known: boolean
  usable: boolean
  unavailable_reason: UnavailableReason | null
  max_output_tokens: number
  price_source: 'override' | 'provider' | 'table' | null
  override: boolean
  tool_calling: boolean | null
  forced_tools: boolean
  missing: boolean
  created_at: string
}

export type NewChatModel = {
  provider_id?: string
  model?: string
  tool_calling?: true
  effort?: true
  input_usd_per_mtok?: string
  output_usd_per_mtok?: string
}

export type CatalogModel = {
  model: string
  name: string | null
  context_window: number | null
  max_output_tokens: number | null
  input_usd_per_mtok: string | null
  output_usd_per_mtok: string | null
  price_source: 'provider' | 'table' | null
  tool_calling: boolean | null
  effort: boolean | null
  forced_tools: boolean | null
  image_input: boolean | null
  missing: boolean
  last_seen_at: string
}

export type Catalog = {
  provider_id: string
  refreshed_at: string | null
  outcome: 'ok' | 'invalid_key' | 'unsupported' | null
  complete: boolean
  models: CatalogModel[]
}

export function getChatModels(workspaceId: string): Promise<{ items: ChatModel[] }> {
  return apiJson<{ items: ChatModel[] }>({
    path: apiPaths.aiChatModels(workspaceId),
    auth: 'required',
  })
}

export function postChatModel(workspaceId: string, body: NewChatModel): Promise<ChatModel> {
  return apiJson<ChatModel>({
    path: apiPaths.aiChatModels(workspaceId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function putDefaultChatModel(workspaceId: string, entryId: string): Promise<ChatModel> {
  return apiJson<ChatModel>({
    path: apiPaths.aiChatModelDefault(workspaceId),
    method: 'PUT',
    body: { entry_id: entryId },
    auth: 'required',
  })
}

export function deleteChatModel(workspaceId: string, entryId: string): Promise<void> {
  return apiVoid({
    path: apiPaths.aiChatModel(workspaceId, entryId),
    method: 'DELETE',
    auth: 'required',
  })
}

export function getCatalog(workspaceId: string, providerId: string): Promise<Catalog> {
  return apiJson<Catalog>({
    path: apiPaths.aiCatalog(workspaceId, providerId),
    auth: 'required',
  })
}

export function postCatalogRefresh(workspaceId: string, providerId: string): Promise<void> {
  return apiVoid({
    path: apiPaths.aiCatalogRefresh(workspaceId, providerId),
    method: 'POST',
    auth: 'required',
  })
}
