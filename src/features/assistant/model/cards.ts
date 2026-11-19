import { type Href, routes } from '@/shared/config/routes'
import { MAX_PARAM_LENGTH, UUID } from './destinations'

const MAX_CARD_IDS = 50
const MIN_DAYS = 1
const MAX_DAYS = 90

export type CardKind =
  | 'machines'
  | 'playbook'
  | 'version'
  | 'diff'
  | 'stats'
  | 'jobs'
  | 'change_request'

export type CardValue =
  | { card: 'machines'; machineIds: string[] }
  | { card: 'machines'; selector: string }
  | { card: 'playbook'; playbookId: string }
  | { card: 'version'; versionId: string }
  | { card: 'diff'; baseVersionId: string; headVersionId: string }
  | { card: 'diff'; changeRequestId: string }
  | { card: 'stats'; playbookId: string; days: number | null }
  | { card: 'jobs'; machineId: string }
  | { card: 'jobs'; changeRequestId: string }
  | { card: 'jobs'; playbookId: string }
  | { card: 'jobs'; jobIds: string[] }
  | { card: 'change_request'; changeRequestId: string }

const KINDS: ReadonlySet<string> = new Set([
  'machines',
  'playbook',
  'version',
  'diff',
  'stats',
  'jobs',
  'change_request',
])

export function isCardKind(value: unknown): value is CardKind {
  return typeof value === 'string' && KINDS.has(value)
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

function ids(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_CARD_IDS) return null
  return value.every(isId) ? (value as string[]) : null
}

function shape(params: Record<string, unknown>, required: string[], optional: string[] = []) {
  const names = Object.keys(params)
  return (
    required.every((name) => name in params) &&
    names.every((name) => required.includes(name) || optional.includes(name))
  )
}

function parseMachines(p: Record<string, unknown>): CardValue | null {
  if (shape(p, ['machine_ids'])) {
    const machineIds = ids(p.machine_ids)
    return machineIds === null ? null : { card: 'machines', machineIds }
  }
  if (shape(p, ['selector'])) {
    const selector = p.selector
    const valid =
      typeof selector === 'string' && selector.length >= 1 && selector.length <= MAX_PARAM_LENGTH
    return valid ? { card: 'machines', selector } : null
  }
  return null
}

function parseDiff(p: Record<string, unknown>): CardValue | null {
  if (shape(p, ['base_version_id', 'head_version_id'])) {
    const { base_version_id: base, head_version_id: head } = p
    return isId(base) && isId(head)
      ? { card: 'diff', baseVersionId: base, headVersionId: head }
      : null
  }
  if (shape(p, ['change_request_id'])) {
    return isId(p.change_request_id) ? { card: 'diff', changeRequestId: p.change_request_id } : null
  }
  return null
}

function parseStats(p: Record<string, unknown>): CardValue | null {
  if (!shape(p, ['playbook_id'], ['days']) || !isId(p.playbook_id)) return null
  if (!('days' in p)) return { card: 'stats', playbookId: p.playbook_id, days: null }
  const days = p.days
  const valid =
    typeof days === 'number' && Number.isInteger(days) && days >= MIN_DAYS && days <= MAX_DAYS
  return valid ? { card: 'stats', playbookId: p.playbook_id, days } : null
}

function parseJobs(p: Record<string, unknown>): CardValue | null {
  if (shape(p, ['machine_id'])) {
    return isId(p.machine_id) ? { card: 'jobs', machineId: p.machine_id } : null
  }
  if (shape(p, ['change_request_id'])) {
    return isId(p.change_request_id) ? { card: 'jobs', changeRequestId: p.change_request_id } : null
  }
  if (shape(p, ['playbook_id'])) {
    return isId(p.playbook_id) ? { card: 'jobs', playbookId: p.playbook_id } : null
  }
  if (shape(p, ['job_ids'])) {
    const jobIds = ids(p.job_ids)
    return jobIds === null ? null : { card: 'jobs', jobIds }
  }
  return null
}

export function parseCard(card: unknown, params: unknown): CardValue | null {
  if (!isCardKind(card)) return null
  if (typeof params !== 'object' || params === null || Array.isArray(params)) return null
  const p = params as Record<string, unknown>
  switch (card) {
    case 'machines':
      return parseMachines(p)
    case 'playbook':
      return shape(p, ['playbook_id']) && isId(p.playbook_id)
        ? { card: 'playbook', playbookId: p.playbook_id }
        : null
    case 'version':
      return shape(p, ['version_id']) && isId(p.version_id)
        ? { card: 'version', versionId: p.version_id }
        : null
    case 'diff':
      return parseDiff(p)
    case 'stats':
      return parseStats(p)
    case 'jobs':
      return parseJobs(p)
    case 'change_request':
      return shape(p, ['change_request_id']) && isId(p.change_request_id)
        ? { card: 'change_request', changeRequestId: p.change_request_id }
        : null
  }
}

export type Interim =
  | { kind: 'text'; key: string; count?: number }
  | { kind: 'link'; key: string; href: Href }
  | { kind: 'selector'; selector: string; key: string; href: Href }

export function interimOf(value: CardValue): Interim {
  switch (value.card) {
    case 'machines':
      if ('selector' in value) {
        return {
          kind: 'selector',
          selector: value.selector,
          key: 'seeOnFleet',
          href: routes.fleet({ selector: value.selector }),
        }
      }
      return value.machineIds.length === 1 && value.machineIds[0] !== undefined
        ? { kind: 'link', key: 'openMachine', href: routes.fleetMachine(value.machineIds[0]) }
        : { kind: 'text', key: 'machinesCount', count: value.machineIds.length }
    case 'playbook':
      return { kind: 'link', key: 'openPlaybook', href: routes.playbook(value.playbookId) }
    case 'version':
      return { kind: 'text', key: 'version' }
    case 'diff':
      return 'changeRequestId' in value
        ? { kind: 'link', key: 'openRequest', href: routes.request(value.changeRequestId) }
        : { kind: 'text', key: 'comparison' }
    case 'stats':
      return { kind: 'link', key: 'openPlaybook', href: routes.playbook(value.playbookId) }
    case 'jobs':
      if ('machineId' in value) {
        return {
          kind: 'link',
          key: 'openMachineJobs',
          href: routes.fleetMachine(value.machineId, { tab: 'jobs' }),
        }
      }
      if ('playbookId' in value) {
        return {
          kind: 'link',
          key: 'openPlaybookActivity',
          href: routes.playbookActivity(value.playbookId),
        }
      }
      if ('changeRequestId' in value) {
        return { kind: 'link', key: 'openRequest', href: routes.request(value.changeRequestId) }
      }
      return { kind: 'text', key: 'jobsCount', count: value.jobIds.length }
    case 'change_request':
      return { kind: 'link', key: 'openRequest', href: routes.request(value.changeRequestId) }
  }
}
