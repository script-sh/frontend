export const AGENTS = ['supervisor', 'navigator', 'playbooks', 'fleet', 'insights'] as const

export const CAPABILITY_NAMES = [
  'generate_steps',
  'explain_version',
  'list_machines',
  'get_machine',
  'list_playbooks',
  'get_playbook',
  'get_version',
  'list_versions',
  'get_playbook_stats',
  'list_playbook_machines',
  'list_jobs',
  'get_job',
  'list_vulnerabilities',
  'get_analysis',
  'list_modules',
  'validate_steps',
  'open_change_request',
  'propose_playbook',
  'propose_rollback',
  'get_change_request',
  'list_change_requests',
  'withdraw_change_request',
  'request_drift_check',
] as const

export function knownAgent(name: string): boolean {
  return (AGENTS as readonly string[]).includes(name)
}

export function knownCapability(name: string): boolean {
  return (CAPABILITY_NAMES as readonly string[]).includes(name)
}

const TOOL_INPUT_LIMIT = 2000

export function toolInputText(input: unknown): string {
  const text = JSON.stringify(input, null, 2) ?? ''
  return text.length > TOOL_INPUT_LIMIT ? text.slice(0, TOOL_INPUT_LIMIT) : text
}

export type StepFamily = 'playbooks' | 'machines' | 'jobs' | 'requests' | 'insights' | 'other'

const FAMILIES: Record<(typeof CAPABILITY_NAMES)[number], StepFamily> = {
  generate_steps: 'playbooks',
  explain_version: 'playbooks',
  list_machines: 'machines',
  get_machine: 'machines',
  list_playbooks: 'playbooks',
  get_playbook: 'playbooks',
  get_version: 'playbooks',
  list_versions: 'playbooks',
  get_playbook_stats: 'insights',
  list_playbook_machines: 'machines',
  list_jobs: 'jobs',
  get_job: 'jobs',
  list_vulnerabilities: 'insights',
  get_analysis: 'insights',
  list_modules: 'playbooks',
  validate_steps: 'playbooks',
  open_change_request: 'requests',
  propose_playbook: 'requests',
  propose_rollback: 'requests',
  get_change_request: 'requests',
  list_change_requests: 'requests',
  withdraw_change_request: 'requests',
  request_drift_check: 'jobs',
}

export function capabilityFamily(name: string): StepFamily {
  return knownCapability(name) ? FAMILIES[name as keyof typeof FAMILIES] : 'other'
}
