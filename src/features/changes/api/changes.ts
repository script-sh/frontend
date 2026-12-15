import { apiPaths, type ChangeParams } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'

export const ATTRIBUTIONS = ['managed', 'managed_indirect', 'unmanaged'] as const
export type Attribution = (typeof ATTRIBUTIONS)[number]

export type Change = {
  id: number
  machine_id: string
  at: string
  since: string | null
  kind: string
  subject: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  attribution: Attribution
  job_id: string | null
  version_id: string | null
  approved_by: number | null
  severity: string
}

export type ChangePage = { items: Change[]; next_cursor: number | null }

export type CalendarDay = { day: string; managed: number; unmanaged: number }

export function getMachineChanges(id: string, q: ChangeParams): Promise<ChangePage> {
  return apiJson<ChangePage>({ path: apiPaths.machineChanges(id, q), auth: 'required' })
}

export function getFleetChanges(workspaceId: string, q: ChangeParams): Promise<ChangePage> {
  return apiJson<ChangePage>({ path: apiPaths.workspaceChanges(workspaceId, q), auth: 'required' })
}

export function getChangesCalendar(
  workspaceId: string,
  days: number,
): Promise<{ days: CalendarDay[] }> {
  return apiJson<{ days: CalendarDay[] }>({
    path: apiPaths.workspaceChangesCalendar(workspaceId, days),
    auth: 'required',
  })
}
