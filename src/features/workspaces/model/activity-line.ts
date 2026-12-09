import type { ActivityEntry } from '../api/policy'

const TEXT_DETAILS = [
  'email',
  'role',
  'old',
  'new',
  'name',
  'mode',
  'cidr',
  'title',
  'analysis_gate',
  'rule',
] as const

const KNOWN_ACTIONS = new Set([
  'invitation.sent',
  'invitation.revoked',
  'member.joined',
  'member.role_changed',
  'member.removed',
  'member.left',
  'workspace.renamed',
  'workspace.deleted',
  'workspace.restored',
  'machine_token.created',
  'machine_token.revoked',
  'ip_rule.added',
  'ip_rule.removed',
  'policy.changed',
  'version.released',
  'version.release_withdrawn',
  'link_limits.set',
  'playbook.moved_in',
  'playbook.moved_out',
  'machine_token.enrolment_closed',
  'version.approved',
  'version.rejected',
  'channel.created',
  'channel.removed',
  'jobs.dispatched',
  'jobs.cancelled',
  'operator.created',
  'operator.changed',
  'operator.paused',
  'operator.resumed',
  'operator.revoked',
  'operator_key.created',
  'operator_key.revoked',
  'operators.frozen',
  'operators.unfrozen',
  'change_request.approved',
  'change_request.rejected',
  'ai_provider.added',
  'ai_provider.changed',
  'ai_provider.disabled',
  'ai_provider.enabled',
  'ai_provider.removed',
  'ai_provider.tested',
  'ai_assignment.set',
  'ai_assignment.removed',
  'ai_budget.set',
  'ai_person_limit.set',
  'assistant.created',
  'assistant.auto_apply',
  'assistant.off',
  'assistant.on',
])

export type ActivityLine = { key: string | null; values: Record<string, string> }

export function activityLine(entry: ActivityEntry): ActivityLine {
  const values: Record<string, string> = {}
  for (const name of TEXT_DETAILS) {
    const value = entry.details[name]
    values[name] = typeof value === 'string' ? value : ''
  }
  const maxPulls = entry.details.max_pulls
  values.max_pulls = typeof maxPulls === 'number' ? String(maxPulls) : ''
  values.rules = describeRules(entry.details.added, '+') + describeRules(entry.details.removed, '−')
  if (entry.action === 'assistant.auto_apply' && entry.details.result === 'refused') {
    return { key: 'workspaces.activity.actions.assistant_auto_apply_refused', values }
  }
  const key = KNOWN_ACTIONS.has(entry.action)
    ? `workspaces.activity.actions.${entry.action.replace('.', '_')}`
    : null
  return { key, values }
}

function describeRules(value: unknown, sign: string): string {
  if (!Array.isArray(value)) return ''
  return value
    .filter(
      (rule): rule is { kind: string; value: string } =>
        typeof rule === 'object' &&
        rule !== null &&
        typeof (rule as { kind?: unknown }).kind === 'string' &&
        typeof (rule as { value?: unknown }).value === 'string',
    )
    .map((rule) => ` ${sign}${rule.kind}:${rule.value}`)
    .join('')
}
