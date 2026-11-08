import type { GenerationStatus } from '../api/types'

export type GenerationFailure =
  | 'noFunds'
  | 'badKey'
  | 'providerBusy'
  | 'providerOff'
  | 'budgetSpent'
  | 'quota'
  | 'unavailable'

const PROVIDER_FAILURES: Readonly<Record<string, GenerationFailure>> = {
  ai_insufficient_funds: 'noFunds',
  ai_invalid_key: 'badKey',
  ai_rate_limited: 'providerBusy',
  ai_provider_disabled: 'providerOff',
  ai_providers_disabled: 'providerOff',
  ai_budget_exceeded: 'budgetSpent',
  ai_cost_unknown: 'budgetSpent',
}

export function generationFailure(code: string, status: number): GenerationFailure {
  return PROVIDER_FAILURES[code] ?? (status === 429 ? 'quota' : 'unavailable')
}

export function remainingToday(status: GenerationStatus): number | null {
  if (status.daily_limit === null || status.used === null) return null
  return Math.max(0, status.daily_limit - status.used)
}

export function withRemaining(
  known: GenerationStatus | undefined,
  remaining: number | null,
): GenerationStatus | undefined {
  if (known === undefined || remaining === null || known.daily_limit === null) return known
  return { ...known, used: known.daily_limit - remaining }
}
