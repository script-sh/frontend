import type { NewAssignment } from '../api/assignments'
import type { TestOutcome } from '../api/providers'
import { priceOfMinute, pricePair } from './money'
import { testModel } from './provider-request'

export const DEFAULT_TOKENS = 4096
export const MIN_TOKENS = 256
export const MAX_TOKENS = 32000

const OUTCOMES: readonly TestOutcome[] = [
  'ok',
  'insufficient_funds',
  'invalid_key',
  'rate_limited',
  'provider_down',
  'model_rejected',
  'no_structured_output',
]

export function assignmentRequest(
  providerId: string,
  model: string,
  tokens: string,
  inputPrice = '',
  outputPrice = '',
) {
  const chosen = testModel(model)
  const parsed = Number(tokens)
  if (providerId === '' || chosen === null) return null
  if (!Number.isInteger(parsed) || parsed < MIN_TOKENS || parsed > MAX_TOKENS) return null
  const prices = pricePair(inputPrice, outputPrice)
  if (prices === null) return null
  return { provider_id: providerId, model: chosen, max_output_tokens: parsed, ...prices }
}

export function transcriptionRequest(
  providerId: string,
  model: string,
  usdPerMinute: string,
): NewAssignment | null {
  const chosen = testModel(model)
  const price = priceOfMinute(usdPerMinute)
  if (providerId === '' || chosen === null || !price.valid) return null
  return {
    provider_id: providerId,
    model: chosen,
    ...(price.value === null ? {} : { usd_per_minute: price.value }),
  }
}

export function failedOutcome(fields: readonly { field: string; code: string }[]) {
  const code = fields.find((issue) => issue.field === 'model')?.code
  return OUTCOMES.find((outcome) => outcome === code) ?? null
}
