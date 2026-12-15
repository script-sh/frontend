import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'

export type ConsistencyRow = {
  name: string
  majority: string | null
  off_majority: number
  versions: Record<string, string | null>
}

export type Consistency = {
  label: string
  groups: { value: string; machines: number }[]
  value: string | null
  machines: { id: string; name: string }[]
  without_inventory: number
  rows: ConsistencyRow[]
  more_rows: boolean
}

export function getConsistency(
  workspaceId: string,
  label: string,
  value: string | undefined,
): Promise<Consistency> {
  return apiJson<Consistency>({
    path: apiPaths.fleetConsistency(workspaceId, label, value),
    auth: 'required',
  })
}
