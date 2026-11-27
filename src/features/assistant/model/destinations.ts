import { type Href, routes } from '@/shared/config/routes'

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const MAX_PARAM_LENGTH = 200

type ParamSpec =
  | { kind: 'id'; required: boolean }
  | { kind: 'text'; required: boolean }
  | { kind: 'choice'; required: boolean; choices: readonly string[] }

const id = (required = true): ParamSpec => ({ kind: 'id', required })
const text = (): ParamSpec => ({ kind: 'text', required: false })
const choice = (choices: readonly string[], required = false): ParamSpec => ({
  kind: 'choice',
  required,
  choices,
})

export const DESTINATIONS = {
  playbooks: { q: text(), tag: text() },
  playbook: {
    playbook_id: id(),
    tab: choice(['steps', 'script', 'versions', 'machines', 'activity', 'run', 'settings']),
  },
  version: { playbook_id: id(), version_id: id() },
  compare: { playbook_id: id(), base_version_id: id(), head_version_id: id() },
  new_playbook: {},
  fleet: { selector: text(), status: text(), q: text(), playbook_id: id(false) },
  machine: { machine_id: id(), tab: choice(['overview', 'packages', 'services', 'jobs']) },
  requests: { state: text() },
  request: { change_request_id: id() },
  workspace_settings: {
    tab: choice(
      ['members', 'general', 'machines', 'operators', 'policy', 'notifications', 'ai', 'activity'],
      true,
    ),
  },
  operator: { operator_id: id() },
  account_settings: {},
} as const satisfies Record<string, Record<string, ParamSpec>>

export type Destination = keyof typeof DESTINATIONS

const FOCUS: Partial<Record<Destination, ReadonlySet<string>>> = {
  account_settings: new Set(['username', 'sign_in_methods']),
  workspace_settings: new Set([
    'rename',
    'pending_approvals',
    'policy',
    'network_rules',
    'notifications',
    'activity',
  ]),
  playbook: new Set([
    'steps',
    'explain',
    'safety_review',
    'run_command',
    'dispatch',
    'link',
    'rename',
    'tags',
    'listing',
    'move',
  ]),
  machine: new Set(['playbooks', 'system', 'packages', 'services']),
}

const SETTINGS_DESTINATIONS: ReadonlySet<Destination> = new Set([
  'workspace_settings',
  'account_settings',
  'operator',
])

export function runsItself(body: { destination: unknown; params: unknown }): boolean {
  if (!isDestination(body.destination) || SETTINGS_DESTINATIONS.has(body.destination)) return false
  const params = plainObject(body.params)
  return !(body.destination === 'playbook' && params?.tab === 'settings')
}

export function focusOf(body: { destination: unknown; focus: unknown }): string | null {
  if (!isDestination(body.destination) || typeof body.focus !== 'string') return null
  return FOCUS[body.destination]?.has(body.focus) === true ? body.focus : null
}

const FLEET_STATUSES: ReadonlySet<string> = new Set(['online', 'offline', 'revoked'])

export function isDestination(value: unknown): value is Destination {
  return typeof value === 'string' && Object.hasOwn(DESTINATIONS, value)
}

function acceptable(spec: ParamSpec, value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (spec.kind === 'id') return UUID.test(value)
  if (value.length < 1 || value.length > MAX_PARAM_LENGTH) return false
  return spec.kind === 'choice' ? spec.choices.includes(value) : true
}

export function acceptableParam(
  destination: Destination,
  name: string,
  value: unknown,
): value is string {
  const spec: ParamSpec | undefined = (DESTINATIONS[destination] as Record<string, ParamSpec>)[name]
  return spec !== undefined && acceptable(spec, value)
}

function plainObject(value: unknown): Record<string, unknown> | null {
  if (value === undefined || value === null) return {}
  if (typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

export function strictParams(
  destination: Destination,
  params: unknown,
): Record<string, string> | null {
  const given = plainObject(params)
  if (given === null) return null
  const allowed: Record<string, ParamSpec> = DESTINATIONS[destination]
  const checked: Record<string, string> = {}
  for (const [name, value] of Object.entries(given)) {
    const spec = allowed[name]
    if (spec === undefined || !acceptable(spec, value)) return null
    checked[name] = value
  }
  for (const [name, spec] of Object.entries(allowed)) {
    if (spec.required && !(name in checked)) return null
  }
  return checked
}

function route(destination: Destination, p: Record<string, string>, workspaceId: string): Href {
  switch (destination) {
    case 'playbooks':
      return routes.playbooks({ q: p.q, tag: p.tag })
    case 'playbook':
      return playbookRoute(p.playbook_id ?? '', p.tab)
    case 'version':
      return routes.playbookVersion(p.playbook_id ?? '', p.version_id ?? '')
    case 'compare':
      return routes.playbookCompare(p.playbook_id ?? '', {
        base: p.base_version_id ?? '',
        head: p.head_version_id ?? '',
      })
    case 'new_playbook':
      return routes.newPlaybook()
    case 'fleet':
      return routes.fleet({
        q: p.q,
        selector: p.selector,
        status: p.status !== undefined && FLEET_STATUSES.has(p.status) ? p.status : undefined,
      })
    case 'machine':
      return routes.fleetMachine(p.machine_id ?? '', {
        tab: p.tab === 'overview' ? undefined : p.tab,
      })
    case 'requests':
      return routes.requests({
        state: p.state === undefined || p.state === 'pending' ? undefined : 'all',
      })
    case 'request':
      return routes.request(p.change_request_id ?? '')
    case 'workspace_settings':
      return routes.workspace(workspaceId, { tab: p.tab })
    case 'operator':
      return routes.operator(workspaceId, p.operator_id ?? '')
    case 'account_settings':
      return routes.settings()
  }
}

function playbookRoute(playbookId: string, tab: string | undefined): Href {
  switch (tab) {
    case 'steps':
      return routes.playbookSteps(playbookId)
    case 'script':
      return routes.playbookScript(playbookId)
    case 'versions':
      return routes.playbookVersions(playbookId)
    case 'machines':
      return routes.playbookMachines(playbookId)
    case 'activity':
      return routes.playbookActivity(playbookId)
    case 'run':
      return routes.playbookRun(playbookId)
    case 'settings':
      return routes.playbookSettings(playbookId)
    default:
      return routes.playbook(playbookId)
  }
}

export function resolveDestination(
  body: { destination: unknown; params: unknown },
  chatWorkspaceId: string,
): Href | null {
  if (!isDestination(body.destination)) return null
  const params = strictParams(body.destination, body.params)
  if (params === null) return null
  return route(body.destination, params, chatWorkspaceId)
}
