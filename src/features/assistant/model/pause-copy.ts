export type PauseAction = 'ai' | 'operators' | 'operator' | null

const PAUSE_ACTIONS = {
  session_cap: null,
  ai_allowance_spent: 'ai',
  ai_budget_exceeded: 'ai',
  ai_insufficient_funds: 'ai',
  ai_cost_unknown: 'ai',
  ai_person_limit_reached: 'ai',
  ai_invalid_key: 'ai',
  ai_unassigned: 'ai',
  ai_provider_disabled: 'ai',
  ai_providers_disabled: 'ai',
  workspace_frozen: 'operators',
  operator_paused: 'operator',
  ai_rate_limited: null,
  ai_provider_down: null,
  ai_allowance_unavailable: null,
  tool_calls: null,
  hops: null,
  failed: null,
  turn_message_missing: null,
  ai_model_not_allowed: 'ai',
  ai_model_unavailable: 'ai',
} as const satisfies Record<string, PauseAction>

export type KnownPauseReason = keyof typeof PAUSE_ACTIONS

export const PAUSE_REASONS = Object.keys(PAUSE_ACTIONS) as KnownPauseReason[]

function isKnownPause(reason: string): reason is KnownPauseReason {
  return Object.hasOwn(PAUSE_ACTIONS, reason)
}

export function pauseCopyKey(reason: string): { key: string; action: PauseAction } {
  if (!isKnownPause(reason)) return { key: 'assistant.pause.unknown', action: null }
  return { key: `assistant.pause.${reason}`, action: PAUSE_ACTIONS[reason] }
}

export const ERROR_CODES = [
  'assistant_unavailable',
  'invalid_route',
  'tools_unavailable',
  'session_ended',
  'operator_kind',
  'session_required',
  'failed',
  'ai_person_limit_reached',
] as const

export function errorCopyKeyFor(code: string): string {
  return (ERROR_CODES as readonly string[]).includes(code)
    ? `assistant.errors.${code}`
    : 'assistant.errors.unknown'
}
