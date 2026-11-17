import type { FleetQuery } from '@/shared/config/routes'

export const FLEET_PAGE_SIZE = 50

export type FleetStatus = 'online' | 'offline' | 'revoked'

export type FleetFilter = {
  q: string | undefined
  selector: string | undefined
  status: FleetStatus | undefined
  playbook: string | undefined
  page: number
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const STATUSES: readonly FleetStatus[] = ['online', 'offline', 'revoked']

function text(value: string | null, limit: number): string | undefined {
  const trimmed = value?.trim()
  return trimmed === undefined || trimmed.length === 0 ? undefined : trimmed.slice(0, limit)
}

export function parseFleetFilter(params: URLSearchParams): FleetFilter {
  const page = Number.parseInt(params.get('page') ?? '', 10)
  const status = params.get('status')
  const playbook = params.get('playbook')?.trim()
  return {
    q: text(params.get('q'), 100),
    selector: text(params.get('selector'), 1000),
    status: STATUSES.find((known) => known === status),
    playbook: playbook !== undefined && UUID.test(playbook) ? playbook : undefined,
    page: Number.isFinite(page) && page > 1 ? page : 1,
  }
}

export function fleetQuery(filter: FleetFilter, change: Partial<FleetFilter>): FleetQuery {
  const next = { ...filter, page: 1, ...change }
  return {
    q: next.q,
    selector: next.selector,
    status: next.status,
    playbook: next.playbook,
    page: next.page,
  }
}

export function labelsText(labels: Record<string, string>): string {
  return Object.entries(labels)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n')
}

export function labelsFrom(text: string): string[] {
  return text
    .split(/[\n,]/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}
