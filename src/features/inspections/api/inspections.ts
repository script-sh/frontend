import type { Job } from '@/features/jobs'
import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'

export const INSPECTIONS = ['top_processes', 'process_tree', 'service_log', 'disk_usage'] as const
export type InspectionName = (typeof INSPECTIONS)[number]

export type InspectionParams = Record<string, string | number>

export type ProcessRow = {
  pid: number
  comm: string
  user: string
  cpu_percent: number
  rss_mb: number
  threads: number
  started?: string
}

export type TreeNode = {
  pid: number
  ppid: number
  comm: string
  rss_kb: number
  total_rss_kb: number
}

export type LogLine = { time: string; priority: number; message: string }

export type DiskEntry = { path: string; bytes: number }

export type InspectionResult =
  | { sort: string; processes: ProcessRow[] }
  | { nodes: TreeNode[]; truncated: boolean }
  | { unit: string; lines: LogLine[] }
  | { path: string; entries: DiskEntry[]; truncated: boolean; complete: boolean }

export type Inspection = {
  job: Job
  inspection: InspectionName
  result: InspectionResult | null
  result_expired: boolean
}

export function requestInspection(
  machineId: string,
  inspection: InspectionName,
  params: InspectionParams,
): Promise<{ job_id: string }> {
  return apiJson<{ job_id: string }>({
    path: apiPaths.machineInspections(machineId),
    method: 'POST',
    body: { inspection, params },
    auth: 'required',
  })
}

export function getInspection(jobId: string): Promise<Inspection> {
  return apiJson<Inspection>({ path: apiPaths.inspection(jobId), auth: 'required' })
}
