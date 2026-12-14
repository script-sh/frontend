import { SEARCH_KINDS, type SearchGroup, type SearchKind } from '../api/inventory'

export type SearchFilter = {
  q: string
  kind: SearchKind | undefined
  version: string | undefined
  page: number
}

const VERSION_PATTERN = /^(<=|>=|=|<|>)\s*[A-Za-z0-9][A-Za-z0-9.+:~_-]{0,199}$/

type Params = { get(name: string): string | null }

export function parseSearchFilter(params: Params): SearchFilter {
  const kind = SEARCH_KINDS.find((candidate) => candidate === params.get('kind'))
  const version = params.get('version')?.trim() ?? ''
  const page = Number(params.get('page'))
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    kind,
    version: VERSION_PATTERN.test(version) ? version : undefined,
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  }
}

export type VersionCount = { version: string; machines: number }

export function versionCounts(group: SearchGroup): VersionCount[] {
  const machinesByVersion = new Map<string, Set<string>>()
  for (const hit of group.hits) {
    const seen = machinesByVersion.get(hit.version) ?? new Set<string>()
    seen.add(hit.machine_id)
    machinesByVersion.set(hit.version, seen)
  }
  return [...machinesByVersion]
    .map(([version, machines]) => ({ version, machines: machines.size }))
    .sort((a, b) => b.machines - a.machines || a.version.localeCompare(b.version))
}
