import type { CatalogModel, ChatModel, NewChatModel } from '../api/chat-models'
import type { ProviderKind } from '../api/providers'
import { pricePair } from './money'

export type ModelPick = {
  providerId: string
  providerKind: ProviderKind
  entry: CatalogModel
  testTools: boolean
  askEffort: boolean
  input: string
  output: string
}

export type CatalogFilter = 'tools' | 'priced' | 'effort'

export const pickKey = (providerId: string, model: string): string => `${providerId}/${model}`

export function toolsUnknown(entry: CatalogModel): boolean {
  return entry.tool_calling === null
}

export function priceUnknown(kind: ProviderKind, entry: CatalogModel): boolean {
  return (
    kind !== 'openrouter' &&
    (entry.input_usd_per_mtok === null || entry.output_usd_per_mtok === null)
  )
}

export function chatModelRequest(pick: ModelPick): NewChatModel | null {
  const { entry } = pick
  if (entry.tool_calling === false || entry.missing) return null
  if (toolsUnknown(entry) && !pick.testTools) return null
  const prices = priceUnknown(pick.providerKind, entry) ? pricePair(pick.input, pick.output) : {}
  if (
    prices === null ||
    (priceUnknown(pick.providerKind, entry) && !('input_usd_per_mtok' in prices))
  )
    return null
  return {
    provider_id: pick.providerId,
    model: entry.model,
    ...(toolsUnknown(entry) ? { tool_calling: true as const } : {}),
    ...(entry.effort === null && pick.askEffort ? { effort: true as const } : {}),
    ...prices,
  }
}

export function isAllowed(
  allowed: readonly ChatModel[],
  providerId: string,
  model: string,
): boolean {
  return allowed.some(
    (item) =>
      item.source === 'workspace' && item.provider_id === providerId && item.model === model,
  )
}

export function visibleModels(
  models: readonly CatalogModel[],
  query: string,
  filters: ReadonlySet<CatalogFilter>,
): CatalogModel[] {
  const needle = query.trim().toLowerCase()
  return models.filter((entry) => {
    if (entry.missing) return false
    if (
      needle !== '' &&
      !entry.model.toLowerCase().includes(needle) &&
      !(entry.name ?? '').toLowerCase().includes(needle)
    )
      return false
    if (filters.has('tools') && entry.tool_calling !== true) return false
    if (filters.has('priced') && entry.input_usd_per_mtok === null) return false
    if (filters.has('effort') && entry.effort !== true) return false
    return true
  })
}
