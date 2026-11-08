import type { NewProvider, ProviderKind } from '../api/providers'

export const MAX_NAME = 100
export const MAX_KEY = 500
export const MAX_BASE_URL = 500
export const MAX_MODEL = 120

export function providerRequest(
  kind: ProviderKind,
  name: string,
  key: string,
  baseUrl: string,
): NewProvider | null {
  const trimmedName = name.trim()
  const trimmedKey = key.trim()
  if (trimmedName === '' || trimmedName.length > MAX_NAME) return null
  if (trimmedKey === '' || trimmedKey.length > MAX_KEY || /\s/.test(trimmedKey)) return null
  if (kind !== 'openai_compatible') return { kind, name: trimmedName, api_key: trimmedKey }
  const url = baseUrl.trim()
  if (!url.startsWith('https://') || url.length > MAX_BASE_URL) return null
  return { kind, name: trimmedName, api_key: trimmedKey, base_url: url }
}

export function testModel(model: string): string | null {
  const trimmed = model.trim()
  return trimmed === '' || trimmed.length > MAX_MODEL ? null : trimmed
}
