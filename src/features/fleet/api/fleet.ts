import { apiPaths, type FleetParams } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export type MachinePlaybook = {
  playbook_id: string
  title: string
  version_id: string
  version_number: number
  current: boolean
  last_at: string
  via: 'pull' | 'apply'
}

export type MetricsNow = {
  cpu: number | null
  memory_percent: number | null
  disk_max_percent: number | null
  at: string
}

export type MachineSummary = {
  id: string
  workspace_id: string
  name: string
  labels: Record<string, string>
  os: string | null
  arch: string | null
  agent_version: string | null
  enrolled_at: string
  last_seen_at: string | null
  online: boolean
  revoked_at: string | null
  token: { id: number; name: string } | null
  playbooks: MachinePlaybook[]
  metrics_now: MetricsNow | null
}

export type MachineFacts = {
  hostname: string
  os: { id: string; version_id: string; pretty_name: string }
  kernel: string
  arch: string
  cpus: number
  memory_mb: number
  disks: { mount: string; size_mb: number; free_mb: number }[]
  packages: { manager: string; items: Record<string, string>; truncated: boolean } | null
  services: { name: string; active: boolean; enabled: boolean }[]
  uptime_seconds: number
  collected_at: string
}

export type Machine = MachineSummary & {
  facts: MachineFacts | null
  facts_at: string | null
  last_address: string | null
}

export type MachinePage = { items: MachineSummary[]; total: number }

export type MachineChange = { name?: string; labels?: string[] }

export function getPlaybookTitle(id: string): Promise<{ title: string }> {
  return apiJson<{ title: string }>({ path: apiPaths.playbook(id), auth: 'required' })
}

export function getMachines(workspaceId: string, params: FleetParams): Promise<MachinePage> {
  return apiJson<MachinePage>({
    path: apiPaths.workspaceMachines(workspaceId, params),
    auth: 'required',
  })
}

export function getMachine(id: string): Promise<Machine> {
  return apiJson<Machine>({ path: apiPaths.machine(id), auth: 'required' })
}

export function patchMachine(id: string, change: MachineChange): Promise<Machine> {
  return apiJson<Machine>({
    path: apiPaths.machine(id),
    method: 'PATCH',
    body: change,
    auth: 'required',
  })
}

export function deleteMachine(id: string): Promise<void> {
  return apiVoid({ path: apiPaths.machine(id), method: 'DELETE', auth: 'required' })
}
