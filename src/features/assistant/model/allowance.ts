import { usd } from '@/shared/lib/format/usd'
import type { AssistantState } from '../api/assistant'

const MICRO = 1_000_000
const CENT = 10_000

export function allowanceLeft(allowance: { limit_usd: number; spent_usd: number }): string {
  const left = Math.max(
    0,
    Math.round(allowance.limit_usd * MICRO) - Math.round(allowance.spent_usd * MICRO),
  )
  if (left === 0) return '$0.00'
  if (left < CENT) return usd(String(left / MICRO))
  const cents = Math.floor(left / CENT)
  return `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`
}

export function allowanceLimit(allowance: { limit_usd: number }): string {
  return usd(String(allowance.limit_usd))
}

export type ComposerGate = 'off' | 'no-model' | 'allowance-spent' | 'workspace-model' | null

export function composerGate(state: AssistantState): ComposerGate {
  if (!state.enabled) return 'off'
  if (state.usable) return null
  if (state.source === 'workspace') return 'workspace-model'
  const spent =
    state.source === 'platform' &&
    state.allowance !== null &&
    state.allowance.spent_usd >= state.allowance.limit_usd
  return spent ? 'allowance-spent' : 'no-model'
}
