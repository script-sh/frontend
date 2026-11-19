import type { Capability, Limits, Operator, OperatorSettings, Risk } from '../api/operators'

export const DEFAULT_LIMITS: Limits = {
  calls_per_minute: 60,
  max_machines: 20,
  open_change_requests: 5,
  checks_per_day: 50,
}

export const LIMIT_BOUNDS: Record<keyof Limits, { min: number; max: number }> = {
  calls_per_minute: { min: 1, max: 600 },
  max_machines: { min: 1, max: 500 },
  open_change_requests: { min: 1, max: 50 },
  checks_per_day: { min: 0, max: 1000 },
}

export const LIMIT_FIELDS = Object.keys(DEFAULT_LIMITS) as (keyof Limits)[]

export type OperatorForm = {
  name: string
  risk: Risk
  capabilities: { kind: 'all' } | { kind: 'chosen'; names: string[] }
  machines: { kind: 'all' } | { kind: 'selector'; selector: string }
  playbooks: { kind: 'all' } | { kind: 'chosen'; ids: string[] }
  limits: Limits
}

export function emptyForm(): OperatorForm {
  return {
    name: '',
    risk: 'read',
    capabilities: { kind: 'all' },
    machines: { kind: 'all' },
    playbooks: { kind: 'all' },
    limits: { ...DEFAULT_LIMITS },
  }
}

export function selectorText(selector: Record<string, string> | null): string {
  if (selector === null) return ''
  return Object.entries(selector)
    .map(([key, value]) => `${key}=${value}`)
    .join(',')
}

export function formOf(operator: Operator): OperatorForm {
  return {
    name: operator.name,
    risk: operator.risk_ceiling,
    capabilities:
      operator.capabilities === null
        ? { kind: 'all' }
        : { kind: 'chosen', names: [...operator.capabilities] },
    machines:
      operator.selector === null
        ? { kind: 'all' }
        : { kind: 'selector', selector: selectorText(operator.selector) },
    playbooks:
      operator.playbook_ids === null
        ? { kind: 'all' }
        : { kind: 'chosen', ids: [...operator.playbook_ids] },
    limits: { ...operator.limits },
  }
}

function bounds(form: OperatorForm): Required<Omit<OperatorSettings, 'name' | 'risk_ceiling'>> {
  const selector = form.machines.kind === 'all' ? '' : form.machines.selector.trim()
  return {
    capabilities: form.capabilities.kind === 'all' ? null : [...form.capabilities.names],
    selector: selector === '' ? null : selector,
    playbook_ids: form.playbooks.kind === 'all' ? null : [...form.playbooks.ids],
    limits: { ...form.limits },
  }
}

export function createRequest(form: OperatorForm): OperatorSettings & { name: string } {
  const { capabilities, selector, playbook_ids, limits } = bounds(form)
  return {
    name: form.name.trim(),
    risk_ceiling: form.risk,
    ...(capabilities === null ? {} : { capabilities }),
    ...(selector === null ? {} : { selector }),
    ...(playbook_ids === null ? {} : { playbook_ids }),
    limits,
  }
}

export function patchRequest(form: OperatorForm, kind: Operator['kind']): OperatorSettings {
  const settings = { risk_ceiling: form.risk, ...bounds(form) }
  return kind === 'assistant' ? settings : { name: form.name.trim(), ...settings }
}

export function riskChoices(current: Risk | null): Risk[] {
  return current === 'act' ? ['read', 'propose', 'act'] : ['read', 'propose']
}

const RANK: Record<Risk, number> = { read: 0, propose: 1, act: 2 }

export function capabilitiesUpTo(all: readonly Capability[], ceiling: Risk): Capability[] {
  return all.filter((capability) => RANK[capability.risk] <= RANK[ceiling])
}

export function limitsValid(limits: Limits): boolean {
  return LIMIT_FIELDS.every((field) => {
    const value = limits[field]
    const { min, max } = LIMIT_BOUNDS[field]
    return Number.isInteger(value) && value >= min && value <= max
  })
}

export type BoundsSummary = {
  machines: string | null
  playbooks: number | null
  capabilities: number | null
}

export function boundsSummary(operator: Operator): BoundsSummary {
  return {
    machines: operator.selector === null ? null : selectorText(operator.selector),
    playbooks: operator.playbook_ids === null ? null : operator.playbook_ids.length,
    capabilities: operator.capabilities === null ? null : operator.capabilities.length,
  }
}

export function lastUsed(operator: Operator): string | null {
  let latest: string | null = null
  for (const key of operator.keys) {
    if (key.last_used_at !== null && (latest === null || key.last_used_at > latest)) {
      latest = key.last_used_at
    }
  }
  return latest
}

export function liveKeys(operator: Operator): number {
  return operator.keys.filter((key) => key.revoked_at === null).length
}

export const MAX_LIVE_KEYS = 5
