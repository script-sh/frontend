import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'

export type TopologyNode = {
  id: string
  kind: 'machine' | 'internet' | 'internal'
  label: string
  machine_id: string | null
  online: boolean | null
  score: number | null
  grade: string | null
  labels: Record<string, string>
  observed_at: string | null
}

export type TopologyEdge = {
  source: string
  target: string
  port: number
  count: number
}

export type Topology = {
  nodes: TopologyNode[]
  edges: TopologyEdge[]
  observed: number
  total: number
}

export function getTopology(workspaceId: string): Promise<Topology> {
  return apiJson<Topology>({ path: apiPaths.fleetTopology(workspaceId), auth: 'required' })
}

export function refreshTopology(workspaceId: string): Promise<{ requested: number }> {
  return apiJson<{ requested: number }>({
    path: apiPaths.fleetTopologyRefresh(workspaceId),
    method: 'POST',
    auth: 'required',
  })
}
