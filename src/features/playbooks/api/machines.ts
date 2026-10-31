import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { RunStatusValue } from './types'

export type MachineKind = 'machine' | 'member' | 'anonymous'

export type Machine = {
  identity: string
  kind: MachineKind
  address: string | null
  username: string | null
  token_name: string | null
  pulls: number
  last_pull: { at: string; version_id: string; version_number: number } | null
  last_run: {
    at: string
    version_number: number
    status: RunStatusValue
    step: number
    total: number
    exit_code: number
    os: string | null
    drifted?: number[]
  } | null
  last_seen_at: string
}

export type TimelineEntry = {
  type: 'pull' | 'run'
  at: string
  version_id: string
  version_number: number
  address: string | null
  cached: boolean | null
  user_agent: string | null
  status: RunStatusValue | null
  step: number | null
  total: number | null
  exit_code: number | null
  seconds: number | null
  os: string | null
  drifted?: number[]
}

export function getMachines(playbookId: string): Promise<{ items: Machine[] }> {
  return apiJson<{ items: Machine[] }>({
    path: apiPaths.playbookMachines(playbookId),
    auth: 'required',
  })
}

export function getMachineTimeline(
  playbookId: string,
  identity: string,
): Promise<{ items: TimelineEntry[] }> {
  return apiJson<{ items: TimelineEntry[] }>({
    path: apiPaths.playbookMachineTimeline(playbookId, identity),
    auth: 'required',
  })
}

export type Fix = { advisory: string; cve: string | null; summary: string; fixed: string }

export type PackageVulnerabilities = {
  name: string
  version: string
  checked_at: string | null
  fixable: Fix[]
  unfixed: number
}

export type MachineVulnerabilities = {
  key: string
  kind: string
  reported_at: string
  os: string | null
  ecosystem: string | null
  packages: PackageVulnerabilities[]
}

export function getVulnerabilities(
  playbookId: string,
): Promise<{ items: MachineVulnerabilities[] }> {
  return apiJson<{ items: MachineVulnerabilities[] }>({
    path: apiPaths.playbookVulnerabilities(playbookId),
    auth: 'required',
  })
}
